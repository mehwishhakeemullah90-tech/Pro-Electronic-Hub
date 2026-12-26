// Loads src/data/products.json into the database, exactly as it is.
// Everything happens in ONE transaction: all tables are emptied and reloaded,
// and if anything fails the database is left exactly as it was.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import pool from "./pool.js";

const JSON_FILE = new URL("../../src/data/products.json", import.meta.url);
const force = process.argv.includes("--force");

// Once the admin panel is used, the database holds the newest data. Seeding would replace it with
// products.json, so refuse while there are admin changes that were never exported.
async function checkNoUnsavedAdminChanges(client) {
  const { rows: [t] } = await client.query("SELECT to_regclass('admin_audit_log') IS NOT NULL AS exists");
  if (!t.exists) return;
  const { rows: [c] } = await client.query(
    `SELECT count(*)::int AS n FROM admin_audit_log
     WHERE action IN ('product.update', 'price.update', 'prices.import')
       AND created_at > coalesce((SELECT max(created_at) FROM admin_audit_log WHERE action = 'catalog.export'), '-infinity')`,
  );
  if (c.n && !force) {
    throw new Error(
      `The database has ${c.n} admin panel change(s) that are not in products.json yet.\n` +
      "Seeding now would overwrite them. Run \"npm run db:export\" first to save them into products.json,\n" +
      "or run \"npm run db:seed -- --force\" to overwrite them on purpose.",
    );
  }
}

// Stop before touching the database if the file would not load cleanly.
function check(data) {
  const errors = [];
  const ids = new Set(data.products.map((p) => p.id));
  const slugs = new Set(data.categories.map((c) => c.slug));
  if (ids.size !== data.products.length) errors.push("duplicate product ids");
  for (const p of data.products) {
    if (!slugs.has(p.category)) errors.push(`${p.id}: unknown category "${p.category}"`);
    if (p.gallery && !p.gallery.length) errors.push(`${p.id}: empty "gallery" list (remove the key instead)`);
    const pr = p.price;
    if (pr) {
      for (const k of ["mrp", "exTax", "salesTax"])
        if (!Number.isInteger(pr[k])) errors.push(`${p.id}: price.${k} must be a whole number`);
      if (pr.exTax + pr.salesTax !== pr.mrp) errors.push(`${p.id}: exTax + salesTax does not equal mrp`);
    }
  }
  for (const c of data.categories)
    if (c.heroProduct && !ids.has(c.heroProduct)) errors.push(`category ${c.slug}: unknown heroProduct "${c.heroProduct}"`);
  for (const f of data.featured) if (!ids.has(f.id)) errors.push(`featured: unknown product "${f.id}"`);
  if (data.products.some((p) => p.price) && !data.priceList?.effectiveFrom) errors.push("priceList.effectiveFrom is missing");
  if (errors.length) throw new Error(`products.json has problems, nothing was changed:\n  - ${errors.join("\n  - ")}`);
}

async function seed() {
  const data = JSON.parse(await readFile(JSON_FILE, "utf8"));
  check(data);
  const { categories, products, featured, priceList } = data;
  const featuredIds = new Set(featured.map((f) => f.id));

  // Row lists for bulk inserts: each list goes in as one parameterised array.
  const images = products.flatMap((p) => (p.gallery ?? []).map((url, i) => [p.id, url, i]));
  const specs = products.flatMap((p) => p.specs.map(([label, value], i) => [p.id, label, value, i]));
  const prices = products.filter((p) => p.price);
  const col = (rows, i) => rows.map((r) => r[i]);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await checkNoUnsavedAdminChanges(client);
    // Price history and the audit log are kept: they are a permanent record.
    await client.query(
      "TRUNCATE featured_products, product_prices, product_specs, product_images, products, categories, price_lists RESTART IDENTITY",
    );

    await client.query(
      `INSERT INTO categories (slug, name, description, hero_product, sort_order)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::int[])`,
      [categories.map((c) => c.slug), categories.map((c) => c.name), categories.map((c) => c.description), categories.map((c) => c.heroProduct ?? null),
       categories.map((_, i) => i)],
    );

    await client.query(
      `INSERT INTO products (id, wp_id, category_slug, model, name, series, image, image_source, official_page, review_note, featured, sort_order)
       SELECT * FROM unnest($1::text[], $2::int[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[], $10::text[], $11::bool[], $12::int[])`,
      [products.map((p) => p.id), products.map((p) => p.wpId ?? null), products.map((p) => p.category),
       products.map((p) => p.model), products.map((p) => p.name), products.map((p) => p.series),
       products.map((p) => p.image ?? null), products.map((p) => p.imageSource ?? null),
       products.map((p) => p.officialPage ?? null), products.map((p) => p.reviewNote ?? ""),
       products.map((p) => featuredIds.has(p.id)), products.map((_, i) => i)],
    );

    await client.query(
      `INSERT INTO product_images (product_id, url, sort_order)
       SELECT * FROM unnest($1::text[], $2::text[], $3::int[])`,
      [col(images, 0), col(images, 1), col(images, 2)],
    );

    await client.query(
      `INSERT INTO product_specs (product_id, label, value, sort_order)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::int[])`,
      [col(specs, 0), col(specs, 1), col(specs, 2), col(specs, 3)],
    );

    if (priceList) {
      await client.query("INSERT INTO price_lists (effective_from, title, currency, note) VALUES ($1, $2, $3, $4)", [
        priceList.effectiveFrom, priceList.title ?? "", priceList.currency, priceList.note ?? "",
      ]);
    }

    await client.query(
      `INSERT INTO product_prices (product_id, mrp, ex_tax, sales_tax, price_list_model, price_list_row, effective_from, currency, source)
       SELECT id, mrp, ex_tax, sales_tax, model, row_no, $7::date, $8, $9
       FROM unnest($1::text[], $2::int[], $3::int[], $4::int[], $5::text[], $6::int[]) AS t(id, mrp, ex_tax, sales_tax, model, row_no)`,
      [prices.map((p) => p.id), prices.map((p) => p.price.mrp), prices.map((p) => p.price.exTax),
       prices.map((p) => p.price.salesTax), prices.map((p) => p.price.priceListModel ?? null),
       prices.map((p) => p.price.priceListRow ?? null), priceList?.effectiveFrom ?? null,
       priceList?.currency ?? "PKR", priceList?.title ?? null],
    );

    await client.query(
      `INSERT INTO featured_products (product_id, title, points, sort_order)
       SELECT id, title, ARRAY(SELECT jsonb_array_elements_text(points)), ord
       FROM unnest($1::text[], $2::text[], $3::jsonb[], $4::int[]) AS t(id, title, points, ord)`,
      [featured.map((f) => f.id), featured.map((f) => f.title ?? null),
       featured.map((f) => JSON.stringify(f.points ?? [])), featured.map((_, i) => i)],
    );

    // Check the counts before committing, so a partial load can never be saved.
    const { rows: [n] } = await client.query(`SELECT
      (SELECT count(*)::int FROM categories) AS categories,
      (SELECT count(*)::int FROM products) AS products,
      (SELECT count(*)::int FROM product_images) AS product_images,
      (SELECT count(*)::int FROM product_specs) AS product_specs,
      (SELECT count(*)::int FROM product_prices) AS product_prices,
      (SELECT count(*)::int FROM featured_products) AS featured_products`);
    const expected = {
      categories: categories.length, products: products.length, product_images: images.length,
      product_specs: specs.length, product_prices: prices.length, featured_products: featured.length,
    };
    for (const [table, count] of Object.entries(expected))
      if (n[table] !== count) throw new Error(`${table}: expected ${count} rows, got ${n[table]}`);

    await client.query("COMMIT"); // the deferred hero_product check runs here
    console.table(n);
    console.log("Seed complete: database matches src/data/products.json.");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error(`Seed failed, the database was not changed.\n${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
