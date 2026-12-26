import { Router } from "express";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { mapFeatured } from "../lib/mapProduct.js";
import { getProductById, listProducts, SORTS } from "../lib/products.js";

export const productsRouter = Router();
export const featuredRouter = Router();

const oneValue = (value, name) => {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new HttpError(400, `Give "${name}" only once.`);
  return value;
};

// GET /api/products?category=refrigerators&sort=price_asc|price_desc|default
productsRouter.get("/", async (req, res) => {
  const category = oneValue(req.query.category, "category") || null;
  const sort = oneValue(req.query.sort, "sort") || "default";
  if (!SORTS.includes(sort)) throw new HttpError(400, `Unknown sort. Use one of: ${SORTS.join(", ")}.`);
  if (category) {
    const { rowCount } = await pool.query("SELECT 1 FROM categories WHERE slug = $1", [category]);
    if (!rowCount) throw new HttpError(404, `Category "${category}" not found.`);
  }
  res.json(await listProducts({ category, sort }));
});

// GET /api/products/:id
productsRouter.get("/:id", async (req, res) => {
  const product = await getProductById(req.params.id);
  if (!product) throw new HttpError(404, "Product not found.");
  res.json(product);
});

// GET /api/featured – the home page list, same shape as "featured" in products.json
featuredRouter.get("/", async (_req, res) => {
  const { rows } = await pool.query("SELECT product_id, title, points FROM featured_products ORDER BY sort_order");
  res.json(rows.map(mapFeatured));
});
