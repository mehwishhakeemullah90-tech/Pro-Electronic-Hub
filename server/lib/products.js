// Reads products, with their photos, specs and price, in products.json shape.
import pool from "../db/pool.js";
import { mapProduct } from "./mapProduct.js";

// Only these fixed ORDER BY clauses can ever be used; user input just picks one by name.
// Ties keep the products.json order, like the website's own sort. Products without a price go last.
const ORDER_BY = {
  default: "p.sort_order",
  price_asc: "pp.mrp ASC NULLS LAST, p.sort_order",
  price_desc: "pp.mrp DESC NULLS LAST, p.sort_order",
};
export const SORTS = Object.keys(ORDER_BY);

const SELECT = `
  SELECT p.*, pp.mrp, pp.ex_tax, pp.sales_tax, pp.price_list_model, pp.price_list_row
  FROM products p
  LEFT JOIN product_prices pp ON pp.product_id = p.id`;

async function withDetails(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [images, specs] = await Promise.all([
    pool.query("SELECT product_id, url FROM product_images WHERE product_id = ANY($1) ORDER BY product_id, sort_order", [ids]),
    pool.query("SELECT product_id, label, value FROM product_specs WHERE product_id = ANY($1) ORDER BY product_id, sort_order", [ids]),
  ]);
  const group = (list, pick) => {
    const map = new Map();
    for (const r of list) {
      if (!map.has(r.product_id)) map.set(r.product_id, []);
      map.get(r.product_id).push(pick(r));
    }
    return map;
  };
  const gallery = group(images.rows, (r) => r.url);
  const specRows = group(specs.rows, (r) => [r.label, r.value]);
  return rows.map((r) => mapProduct(r, gallery.get(r.id), specRows.get(r.id)));
}

export async function listProducts({ category = null, sort = "default" } = {}) {
  const { rows } = await pool.query(
    `${SELECT} WHERE ($1::text IS NULL OR p.category_slug = $1) ORDER BY ${ORDER_BY[sort]}`,
    [category],
  );
  return withDetails(rows);
}

export async function getProductById(id) {
  const { rows } = await pool.query(`${SELECT} WHERE p.id = $1`, [id]);
  return (await withDetails(rows))[0] ?? null;
}
