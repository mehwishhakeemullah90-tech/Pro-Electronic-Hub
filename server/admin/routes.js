// /api/admin/* – the admin panel API. Everything except login/session needs a signed-in admin.
import { createHash } from "node:crypto";
import express, { Router } from "express";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { login, logout, requireAdmin, sessionInfo } from "./auth.js";
import leadsRouter, { newLeadsCount } from "./leads.js";
import { analyseImport, lockPrices, samePrice, writePrice } from "./prices.js";
import * as v from "./validate.js";

const router = Router();
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store"); // admin answers must never be cached anywhere
  res.set("X-Robots-Tag", "noindex, nofollow");
  next();
});
router.use(express.json({ limit: "2mb" }));

router.post("/login", login);
router.post("/logout", logout);
router.get("/session", sessionInfo);
router.use(requireAdmin);
router.use("/leads", leadsRouter);

// Runs fn inside one transaction: everything is saved, or nothing is.
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

const audit = (client, action, productId, details) =>
  client.query("INSERT INTO admin_audit_log (action, product_id, details) VALUES ($1, $2, $3)", [action, productId, details]);

// A version number for "someone else changed this product" checks: updated_at in microseconds.
const VERSION = "(extract(epoch FROM p.updated_at) * 1000000)::bigint::text";

async function productDetail(db, id) {
  const { rows: [p] } = await db.query(
    `SELECT p.id, p.model, p.name, p.series, p.category_slug, c.name AS category_name, p.review_note, p.featured,
            p.image, p.official_page, p.updated_at, ${VERSION} AS version,
            pp.mrp, pp.ex_tax, pp.sales_tax, pp.effective_from::text AS effective_from, pp.price_list_model
     FROM products p JOIN categories c ON c.slug = p.category_slug
     LEFT JOIN product_prices pp ON pp.product_id = p.id WHERE p.id = $1`,
    [id],
  );
  if (!p) return null;
  const [images, specs] = await Promise.all([
    db.query("SELECT url FROM product_images WHERE product_id = $1 ORDER BY sort_order", [id]),
    db.query("SELECT label, value FROM product_specs WHERE product_id = $1 ORDER BY sort_order", [id]),
  ]);
  return {
    id: p.id, model: p.model, name: p.name, series: p.series, category: p.category_slug, category_name: p.category_name,
    review_note: p.review_note, featured: p.featured, image: p.image, official_page: p.official_page,
    gallery: images.rows.map((r) => r.url), specs: specs.rows.map((r) => [r.label, r.value]),
    price: p.mrp === null ? null : { mrp: p.mrp, ex_tax: p.ex_tax, sales_tax: p.sales_tax, effective_from: p.effective_from, price_list_model: p.price_list_model },
    updated_at: p.updated_at, version: p.version,
  };
}

function checkVersion(body, current) {
  if (typeof body.version !== "string") throw new HttpError(400, "Missing version. Reload the page and try again.");
  if (body.version !== current.version) {
    throw new HttpError(409, "This product was changed somewhere else after you opened it. Reload the page to see the latest version.");
  }
}

// GET /api/admin/dashboard – products per category, the last 10 price changes and the number of new leads
router.get("/dashboard", async (_req, res) => {
  const [cats, recent, newLeads] = await Promise.all([
    pool.query(`SELECT c.slug, c.name, count(p.id)::int AS count FROM categories c
                LEFT JOIN products p ON p.category_slug = c.slug GROUP BY c.slug, c.name, c.sort_order ORDER BY c.sort_order`),
    pool.query(`SELECT h.id, h.product_id, p.model, h.old_mrp, h.new_mrp, h.source, h.note, h.changed_at
                FROM price_history h LEFT JOIN products p ON p.id = h.product_id ORDER BY h.changed_at DESC, h.id DESC LIMIT 10`),
    newLeadsCount(),
  ]);
  res.json({
    total: cats.rows.reduce((n, c) => n + c.count, 0),
    categories: cats.rows,
    recent_price_changes: recent.rows,
    new_leads: newLeads, // null until migration 003 has run on this database
  });
});

// GET /api/admin/products?q=&category=&sort=
const SORTS = {
  default: "p.sort_order",
  model: "p.model",
  mrp_asc: "pp.mrp ASC NULLS LAST, p.sort_order",
  mrp_desc: "pp.mrp DESC NULLS LAST, p.sort_order",
  updated_desc: "p.updated_at DESC, p.sort_order",
};
router.get("/products", async (req, res) => {
  const one = (k) => (typeof req.query[k] === "string" ? req.query[k] : undefined);
  const q = (one("q") ?? "").trim().slice(0, 100);
  const category = one("category") || null;
  const sort = one("sort") || "default";
  if (!(sort in SORTS)) throw new HttpError(400, `Unknown sort. Use one of: ${Object.keys(SORTS).join(", ")}.`);
  const like = q ? `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  const { rows } = await pool.query(
    `SELECT p.id, p.model, p.name, p.series, p.category_slug AS category, c.name AS category_name, p.featured, p.updated_at,
            pp.mrp, pp.ex_tax, pp.sales_tax, pp.effective_from::text AS effective_from
     FROM products p JOIN categories c ON c.slug = p.category_slug LEFT JOIN product_prices pp ON pp.product_id = p.id
     WHERE ($1::text IS NULL OR p.category_slug = $1)
       AND ($2::text IS NULL OR p.model ILIKE $2 OR p.name ILIKE $2 OR p.series ILIKE $2 OR p.id ILIKE $2)
     ORDER BY ${SORTS[sort]}`,
    [category, like],
  );
  res.json({ products: rows });
});

// GET /api/admin/products/:id
router.get("/products/:id", async (req, res) => {
  const product = await productDetail(pool, req.params.id);
  if (!product) throw new HttpError(404, "Product not found.");
  res.json(product);
});

// PATCH /api/admin/products/:id – name, series, review_note, featured, specs, gallery order, main image
router.patch("/products/:id", async (req, res) => {
  const body = req.body ?? {};
  const FIELDS = ["name", "series", "review_note", "featured", "specs", "gallery", "image"];
  const unknown = Object.keys(body).filter((k) => k !== "version" && !FIELDS.includes(k));
  if (unknown.length) throw new HttpError(400, `These fields can't be changed here: ${unknown.join(", ")}.`);

  const product = await transaction(async (client) => {
    const { rows: [locked] } = await client.query("SELECT id FROM products WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (!locked) throw new HttpError(404, "Product not found.");
    const cur = await productDetail(client, req.params.id);
    checkVersion(body, cur);

    const next = {};
    if ("name" in body) next.name = v.text(body.name, "Name", { min: 1, max: 120 });
    if ("series" in body) next.series = v.text(body.series, "Series", { max: 120 });
    if ("review_note" in body) next.review_note = v.text(body.review_note, "Review note", { max: 2000 });
    if ("featured" in body) next.featured = v.boolean(body.featured, "Featured");
    if ("specs" in body) next.specs = v.specs(body.specs);
    if ("gallery" in body) next.gallery = v.galleryOrder(body.gallery, cur.gallery);
    if ("image" in body) next.image = v.mainImage(body.image, { currentImage: cur.image, gallery: cur.gallery });

    const changed = Object.keys(next).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(cur[k]));
    if (!changed.length) return { ...cur, unchanged: true };

    const simple = changed.filter((k) => ["name", "series", "review_note", "featured", "image"].includes(k));
    if (simple.length) {
      const sets = simple.map((k, i) => `${k} = $${i + 2}`).join(", "); // column names come from the fixed list above
      await client.query(`UPDATE products SET ${sets} WHERE id = $1`, [cur.id, ...simple.map((k) => next[k])]);
    } else {
      await client.query("UPDATE products SET updated_at = now() WHERE id = $1", [cur.id]);
    }
    if (changed.includes("specs")) {
      await client.query("DELETE FROM product_specs WHERE product_id = $1", [cur.id]);
      await client.query(
        `INSERT INTO product_specs (product_id, label, value, sort_order)
         SELECT $1, label, value, ord - 1 FROM unnest($2::text[], $3::text[]) WITH ORDINALITY AS t(label, value, ord)`,
        [cur.id, next.specs.map((s) => s[0]), next.specs.map((s) => s[1])],
      );
    }
    if (changed.includes("gallery")) {
      await client.query("DELETE FROM product_images WHERE product_id = $1", [cur.id]);
      await client.query(
        "INSERT INTO product_images (product_id, url, sort_order) SELECT $1, url, ord - 1 FROM unnest($2::text[]) WITH ORDINALITY AS t(url, ord)",
        [cur.id, next.gallery],
      );
    }
    if (changed.includes("featured")) {
      if (next.featured) {
        // New featured card: titled with the product's series, no bullet points, shown last.
        await client.query(
          `INSERT INTO featured_products (product_id, title, points, sort_order)
           SELECT $1, $2, '{}', coalesce(max(sort_order) + 1, 0) FROM featured_products ON CONFLICT (product_id) DO NOTHING`,
          [cur.id, next.series ?? cur.series ?? cur.name],
        );
      } else {
        await client.query("DELETE FROM featured_products WHERE product_id = $1", [cur.id]);
      }
    }
    await audit(client, "product.update", cur.id, {
      changed,
      before: Object.fromEntries(changed.map((k) => [k, cur[k]])),
      after: Object.fromEntries(changed.map((k) => [k, next[k]])),
    });
    return productDetail(client, cur.id);
  });
  res.json(product);
});

// PATCH /api/admin/products/:id/price  { mrp, ex_tax, sales_tax, effective_from, note, version }
router.patch("/products/:id/price", async (req, res) => {
  const body = req.body ?? {};
  const next = {
    mrp: v.price(body.mrp, "MRP"),
    ex_tax: v.price(body.ex_tax, "Price without tax"),
    sales_tax: v.price(body.sales_tax, "Sales tax"),
    effective_from: v.isoDate(body.effective_from, "Effective from"),
  };
  if (next.ex_tax + next.sales_tax !== next.mrp) {
    throw new HttpError(400, `Price without tax + sales tax must equal the MRP (${next.ex_tax} + ${next.sales_tax} = ${next.ex_tax + next.sales_tax}, not ${next.mrp}).`);
  }
  const note = body.note === undefined ? "" : v.text(body.note, "Note", { max: 500 });

  const product = await transaction(async (client) => {
    const old = (await lockPrices(client, [req.params.id]));
    if (!old.has(req.params.id)) throw new HttpError(404, "Product not found.");
    const cur = await productDetail(client, req.params.id);
    checkVersion(body, cur);
    const before = old.get(req.params.id);
    if (samePrice(before, next)) return { ...cur, unchanged: true };
    await writePrice(client, cur.id, before, next, { source: "admin", note });
    await audit(client, "price.update", cur.id, { before, after: next, note });
    return productDetail(client, cur.id);
  });
  res.json(product);
});

// GET /api/admin/products/:id/price-history
router.get("/products/:id/price-history", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, old_mrp, new_mrp, old_ex_tax, new_ex_tax, old_sales_tax, new_sales_tax,
            old_effective_from::text AS old_effective_from, new_effective_from::text AS new_effective_from, source, note, changed_at
     FROM price_history WHERE product_id = $1 ORDER BY changed_at DESC, id DESC LIMIT 200`,
    [req.params.id],
  );
  res.json({ history: rows });
});

// POST /api/admin/prices/import  { csv }                         -> preview, changes nothing
//                                { csv, confirm: true, fingerprint } -> applies exactly that preview
// Only prices of existing products change: products are never created or deleted here.
router.post("/prices/import", async (req, res) => {
  const { csv, confirm, fingerprint, note } = req.body ?? {};
  if (typeof csv !== "string") throw new HttpError(400, "Send the CSV file's contents.");
  if (!confirm) return res.json({ applied: false, ...(await analyseImport(pool, csv)) });

  if (typeof fingerprint !== "string") throw new HttpError(400, "Preview the file before applying it.");
  const importNote = note === undefined || note === "" ? "CSV import" : v.text(note, "Note", { max: 500 });
  const result = await transaction(async (client) => {
    const preview = await analyseImport(client, csv, { lock: true });
    if (preview.fingerprint !== fingerprint) {
      throw new HttpError(409, "Prices changed since you previewed this file. Preview it again before applying.");
    }
    for (const c of preview.changed) {
      await writePrice(client, c.product_id, c.old, c.new, { source: "import", note: importNote });
    }
    await audit(client, "prices.import", null, {
      file_sha256: createHash("sha256").update(csv).digest("hex"),
      summary: preview.summary,
      products: preview.changed.map((c) => c.product_id),
      note: importNote,
    });
    return preview;
  });
  res.json({ applied: true, summary: result.summary, changed: result.changed });
});

export default router;
