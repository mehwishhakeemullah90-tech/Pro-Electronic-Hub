// Compares row counts in the database with src/data/products.json.
// npm run db:check (local) or npm run db:check:neon. Exits with an error if anything differs.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import pool from "./pool.js";

const data = JSON.parse(await readFile(new URL("../../src/data/products.json", import.meta.url), "utf8"));
const expected = {
  categories: data.categories.length,
  products: data.products.length,
  product_images: data.products.reduce((n, p) => n + (p.gallery?.length ?? 0), 0),
  product_specs: data.products.reduce((n, p) => n + p.specs.length, 0),
  product_prices: data.products.filter((p) => p.price).length,
  featured_products: data.featured.length,
  price_lists: data.priceList ? 1 : 0,
};

try {
  const host = new URL(process.env.DATABASE_URL).hostname;
  const { rows: [info] } = await pool.query("SELECT current_database() AS db, split_part(version(), ' ', 2) AS version");
  console.log(`Database: ${host.endsWith(".neon.tech") ? "Neon" : "local"} · ${info.db} · PostgreSQL ${info.version}`);
  const rows = [];
  for (const [table, json] of Object.entries(expected)) {
    // Table names come from the fixed list above, never from input.
    const { rows: [r] } = await pool.query(`SELECT count(*)::int AS n FROM ${table}`);
    rows.push({ table, database: r.n, "products.json": json, match: r.n === json ? "yes" : "NO" });
  }
  console.table(rows);
  if (rows.some((r) => r.match !== "yes")) {
    console.error("Some counts differ. Run the seed again.");
    process.exitCode = 1;
  } else console.log("All counts match products.json.");
} catch (err) {
  console.error(`Check failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
