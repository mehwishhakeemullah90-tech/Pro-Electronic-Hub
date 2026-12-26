// Writes the database back into src/data/products.json, in exactly the same shape and formatting,
// so the website's built-in fallback never shows old prices.
//   npm run db:export            (local database)      npm run db:export:neon   (Neon)
//   add -- --check to only report what would change, without writing.
import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import pool from "./pool.js";
import { mapCategory, mapFeatured, mapPriceList } from "../lib/mapProduct.js";
import { listProducts } from "../lib/products.js";

const FILE = new URL("../../src/data/products.json", import.meta.url);
const checkOnly = process.argv.includes("--check");

async function exportCatalog() {
  const [categories, products, featured, priceList] = await Promise.all([
    pool.query("SELECT slug, name, description, hero_product FROM categories ORDER BY sort_order").then((r) => r.rows.map(mapCategory)),
    listProducts(),
    pool.query("SELECT product_id, title, points FROM featured_products ORDER BY sort_order").then((r) => r.rows.map(mapFeatured)),
    pool.query("SELECT title, effective_from::text AS effective_from, currency, note FROM price_lists ORDER BY effective_from DESC LIMIT 1")
      .then((r) => (r.rows[0] ? mapPriceList(r.rows[0]) : undefined)),
  ]);
  if (!products.length || !categories.length) throw new Error("The database has no products. Nothing was written.");
  for (const p of products) {
    if (p.price && p.price.exTax + p.price.salesTax !== p.price.mrp) throw new Error(`${p.id}: price does not add up. Nothing was written.`);
  }

  const data = { categories, products, featured };
  if (priceList) data.priceList = priceList;

  const oldText = await readFile(FILE, "utf8");
  const eol = oldText.includes("\r\n") ? "\r\n" : "\n"; // keep the file's own line endings
  const newText = JSON.stringify(data, null, 1).replace(/\n/g, eol);
  if (newText === oldText) {
    console.log("products.json is already up to date with the database.");
    return;
  }

  // Say what changed, product by product.
  const old = JSON.parse(oldText);
  const before = new Map(old.products.map((p) => [p.id, p]));
  const prices = [];
  const other = [];
  for (const p of products) {
    const o = before.get(p.id);
    if (!o) other.push(`${p.id} (new)`);
    else {
      if (JSON.stringify(o.price) !== JSON.stringify(p.price)) prices.push(`${p.model}: ${o.price?.mrp ?? "no price"} -> ${p.price?.mrp ?? "no price"}`);
      const { price: _a, ...restOld } = o;
      const { price: _b, ...restNew } = p;
      if (JSON.stringify(restOld) !== JSON.stringify(restNew)) other.push(p.model);
    }
  }
  for (const o of old.products) if (!products.some((p) => p.id === o.id)) other.push(`${o.id} (removed)`);
  if (prices.length) console.log(`Price changes (${prices.length}):\n  ${prices.join("\n  ")}`);
  if (other.length) console.log(`Other product changes (${other.length}): ${other.join(", ")}`);
  for (const k of ["categories", "featured", "priceList"]) {
    if (JSON.stringify(old[k]) !== JSON.stringify(data[k])) console.log(`${k} changed.`);
  }

  if (checkOnly) {
    console.log("\nproducts.json is OUT OF DATE (nothing written: --check). Run npm run db:export to update it.");
    process.exitCode = 1;
    return;
  }
  await writeFile(FILE, newText);
  await pool.query("INSERT INTO admin_audit_log (action, details) VALUES ('catalog.export', $1)", [{ products: products.length }])
    .catch(() => {}); // the database may not have the admin tables yet
  console.log("\nproducts.json updated. Next: npm run build, then commit and push src/data/products.json.");
}

exportCatalog()
  .catch((err) => {
    console.error(`Export failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
