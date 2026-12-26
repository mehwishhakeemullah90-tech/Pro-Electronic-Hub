import { Router } from "express";
import pool from "../db/pool.js";
import { mapCategory } from "../lib/mapProduct.js";

const router = Router();

// GET /api/categories – all categories, in products.json order
router.get("/", async (_req, res) => {
  const { rows } = await pool.query("SELECT slug, name, description, hero_product FROM categories ORDER BY sort_order");
  res.json(rows.map(mapCategory));
});

export default router;
