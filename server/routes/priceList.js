import { Router } from "express";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { mapPriceList } from "../lib/mapProduct.js";

const router = Router();

// GET /api/price-list – the current price list, same shape as "priceList" in products.json
router.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT title, effective_from::text AS effective_from, currency, note FROM price_lists ORDER BY effective_from DESC LIMIT 1",
  );
  if (!rows.length) throw new HttpError(404, "No price list found.");
  res.json(mapPriceList(rows[0]));
});

export default router;
