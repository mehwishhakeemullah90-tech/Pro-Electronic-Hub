// Price changes: one product at a time (edit page) or many at once (CSV import).
// Every change runs inside the caller's transaction and writes a price_history row.
import { createHash } from "node:crypto";
import HttpError from "../lib/httpError.js";
import { parseCsv } from "./csv.js";
import { MAX_PRICE } from "./validate.js";

// Current price of each given product (locked for update when inside a transaction).
export async function lockPrices(client, productIds) {
  const { rows } = await client.query(
    `SELECT p.id, pp.mrp, pp.ex_tax, pp.sales_tax, pp.effective_from::text AS effective_from
     FROM products p LEFT JOIN product_prices pp ON pp.product_id = p.id
     WHERE p.id = ANY($1) FOR UPDATE OF p`,
    [productIds],
  );
  return new Map(rows.map((r) => [r.id, r.mrp === null ? null : r]));
}

export const samePrice = (a, b) =>
  a !== null && a.mrp === b.mrp && a.ex_tax === b.ex_tax && a.sales_tax === b.sales_tax && a.effective_from === b.effective_from;

// Saves one new price and records it in price_history. `old` is the current price or null.
export async function writePrice(client, productId, old, next, { source, note }) {
  await client.query(
    `INSERT INTO product_prices (product_id, mrp, ex_tax, sales_tax, effective_from, currency, source)
     VALUES ($1, $2, $3, $4, $5, 'PKR', 'admin')
     ON CONFLICT (product_id) DO UPDATE SET mrp = EXCLUDED.mrp, ex_tax = EXCLUDED.ex_tax,
       sales_tax = EXCLUDED.sales_tax, effective_from = EXCLUDED.effective_from`,
    [productId, next.mrp, next.ex_tax, next.sales_tax, next.effective_from],
  );
  await client.query(
    `INSERT INTO price_history (product_id, old_mrp, new_mrp, old_ex_tax, new_ex_tax, old_sales_tax, new_sales_tax,
       old_effective_from, new_effective_from, source, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [productId, old?.mrp ?? null, next.mrp, old?.ex_tax ?? null, next.ex_tax, old?.sales_tax ?? null, next.sales_tax,
     old?.effective_from ?? null, next.effective_from, source, note],
  );
  await client.query("UPDATE products SET updated_at = now() WHERE id = $1", [productId]);
}

// ---------- CSV import ----------

const MAX_ROWS = 5000;
const REQUIRED = ["model", "ex_tax", "sales_tax", "mrp"];
const normaliseModel = (s) => String(s).toUpperCase().replace(/\s+/g, "");
const header = (s) => s.trim().toLowerCase().replace(/[\s-]+/g, "_");

// "33500", "33,500" or "1,23,400" (and "33500.00") become 33500. Anything else is rejected, never rounded.
function readAmount(raw) {
  const v = String(raw).trim().replace(/\s/g, "");
  if (!/^(\d+|\d{1,3}(,\d{2,3})+)(\.0+)?$/.test(v)) return null;
  const n = Number(v.replace(/,/g, "").replace(/\.0+$/, ""));
  return Number.isSafeInteger(n) && n > 0 && n <= MAX_PRICE ? n : null;
}

function readDate(raw) {
  const v = String(raw ?? "").trim();
  if (!v) return { value: null };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: "effective_from must look like 2026-12-01" };
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return { error: "effective_from is not a real date" };
  return { value: v };
}

// Reads the file and compares it with the database. Changes nothing.
// Returns the preview, plus a fingerprint of the exact changes so "apply" can check nothing moved since.
export async function analyseImport(client, csv, { lock = false } = {}) {
  if (typeof csv !== "string" || !csv.trim()) throw new HttpError(400, "The file is empty.");
  let table;
  try {
    table = parseCsv(csv).filter((r) => r.some((c) => c.trim() !== ""));
  } catch (err) {
    throw new HttpError(400, `The file could not be read: ${err.message}`);
  }
  if (table.length < 2) throw new HttpError(400, "The file needs a header row and at least one price row.");
  if (table.length - 1 > MAX_ROWS) throw new HttpError(400, `The file has more than ${MAX_ROWS} rows.`);

  const cols = table[0].map(header);
  const missing = REQUIRED.filter((c) => !cols.includes(c));
  if (missing.length) throw new HttpError(400, `Missing column(s): ${missing.join(", ")}. The header must be: model, ex_tax, sales_tax, mrp, effective_from`);
  const at = (row, name) => (cols.includes(name) ? row[cols.indexOf(name)] ?? "" : "");

  // Every product, found by its model or its price-list model ("HR-66 B"), ignoring spaces and case.
  const { rows: products } = await client.query(
    "SELECT p.id, p.model, pp.price_list_model FROM products p LEFT JOIN product_prices pp ON pp.product_id = p.id",
  );
  const byModel = new Map();
  for (const p of products) {
    for (const m of new Set([p.model, p.price_list_model].filter(Boolean).map(normaliseModel))) {
      byModel.set(m, [...new Set([...(byModel.get(m) ?? []), p.id])]);
    }
  }

  const result = { changed: [], unchanged: [], unmatched: [], invalid: [] };
  const parsed = [];
  table.slice(1).forEach((r, i) => {
    const row = i + 2; // line number in the file (line 1 is the header)
    const model = at(r, "model").trim();
    const bad = (reason) => result.invalid.push({ row, model, reason });
    if (!model) return bad("model is empty");
    const ids = byModel.get(normaliseModel(model)) ?? [];
    if (ids.length > 1) return bad("matches more than one product");
    const mrp = readAmount(at(r, "mrp"));
    const exTax = readAmount(at(r, "ex_tax"));
    const tax = readAmount(at(r, "sales_tax"));
    if (mrp === null || exTax === null || tax === null) return bad("ex_tax, sales_tax and mrp must be whole numbers above 0");
    if (exTax + tax !== mrp) return bad(`ex_tax + sales_tax = ${exTax + tax}, but mrp is ${mrp}`);
    const date = readDate(at(r, "effective_from"));
    if (date.error) return bad(date.error);
    if (!ids.length) return result.unmatched.push({ row, model });
    parsed.push({ row, model, productId: ids[0], next: { mrp, ex_tax: exTax, sales_tax: tax, effective_from: date.value } });
  });

  // The same product twice in one file is ambiguous: skip all of its rows.
  const count = new Map();
  for (const p of parsed) count.set(p.productId, (count.get(p.productId) ?? 0) + 1);
  const unique = parsed.filter((p) => {
    if (count.get(p.productId) === 1) return true;
    result.invalid.push({ row: p.row, model: p.model, reason: "this product appears more than once in the file" });
    return false;
  });

  const current = lock
    ? await lockPrices(client, unique.map((p) => p.productId))
    : new Map((await client.query(
        "SELECT p.id, pp.mrp, pp.ex_tax, pp.sales_tax, pp.effective_from::text AS effective_from FROM products p LEFT JOIN product_prices pp ON pp.product_id = p.id WHERE p.id = ANY($1)",
        [unique.map((p) => p.productId)],
      )).rows.map((r) => [r.id, r.mrp === null ? null : r]));

  for (const p of unique) {
    const old = current.get(p.productId);
    const next = { ...p.next, effective_from: p.next.effective_from ?? old?.effective_from ?? null };
    if (!next.effective_from) {
      result.invalid.push({ row: p.row, model: p.model, reason: "effective_from is needed for a product without a price" });
      continue;
    }
    const entry = { row: p.row, model: p.model, product_id: p.productId, old, new: next };
    (samePrice(old, next) ? result.unchanged : result.changed).push(entry);
  }
  result.invalid.sort((a, b) => a.row - b.row);

  const fingerprint = createHash("sha256")
    .update(JSON.stringify(result.changed.map((c) => [c.product_id, c.old, c.new])))
    .digest("hex");
  return {
    fingerprint,
    summary: {
      rows: table.length - 1,
      matched: result.changed.length + result.unchanged.length,
      changed: result.changed.length,
      unchanged: result.unchanged.length,
      unmatched: result.unmatched.length,
      invalid: result.invalid.length,
    },
    ...result,
  };
}
