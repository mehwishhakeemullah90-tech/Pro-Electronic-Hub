// POST /api/leads – the public site sends one customer (WhatsApp or contact form) here.
// Answers only { ok: true } or an error message: it never sends back anyone's data.
// Names, phone numbers and emails are never written to the server log.
import { createHmac } from "node:crypto";
import express, { Router } from "express";
import { clientIp } from "../admin/auth.js";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { validateLead } from "../lib/leads.js";
import { isSameSiteRequest } from "../lib/origins.js";

const LIMIT = 5; // forms per visitor…
const WINDOW_MINUTES = 10; // …in this many minutes

const router = Router();
router.use(express.json({ limit: "10kb" }));

// A keyed hash of the visitor's IP address: the same visitor gets the same key, but the address
// itself is never stored and can't be worked out from the key.
const visitorKey = (req) =>
  createHmac("sha256", process.env.SESSION_SECRET || "electronic-hub-lead-limit").update(`lead:${clientIp(req)}`).digest("base64url");

// Counts this form and says whether the visitor is over the limit. Old windows are deleted first,
// so a hashed address is kept for at most 10 minutes.
async function overLimit(key) {
  await pool.query("DELETE FROM lead_rate_limits WHERE window_start < now() - make_interval(mins => $1)", [WINDOW_MINUTES]);
  const { rows: [row] } = await pool.query(
    `INSERT INTO lead_rate_limits AS l (key, count, window_start) VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET count = l.count + 1 RETURNING count`,
    [key],
  );
  return row.count > LIMIT;
}

// Links the lead to a catalogue product when the id or model is a real one.
async function matchProduct(lead) {
  if (lead.product_id) {
    const { rows } = await pool.query("SELECT id, model FROM products WHERE id = $1", [lead.product_id]);
    return rows.length ? { ...lead, product_model: rows[0].model } : { ...lead, product_id: null };
  }
  if (lead.product_model) {
    const { rows } = await pool.query("SELECT id, model FROM products WHERE lower(model) = lower($1) LIMIT 1", [lead.product_model]);
    if (rows.length) return { ...lead, product_id: rows[0].id, product_model: rows[0].model };
  }
  return lead;
}

router.post("/", async (req, res) => {
  if (!isSameSiteRequest(req)) throw new HttpError(403, "Request blocked. Reload the page and try again.");
  if (await overLimit(visitorKey(req))) {
    res.set("Retry-After", String(WINDOW_MINUTES * 60));
    throw new HttpError(429, "Too many forms sent. Please try again in a few minutes.");
  }
  // Hidden "website" field: people never see it, so only bots fill it in. Pretend it worked, save nothing.
  if (typeof req.body?.website === "string" && req.body.website.trim() !== "") return res.json({ ok: true });

  const lead = await matchProduct(validateLead(req.body));
  await pool.query(
    `INSERT INTO leads (name, phone, email, wants_offers, topic, product_id, product_model, source, page_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [lead.name, lead.phone, lead.email, lead.wants_offers, lead.topic, lead.product_id, lead.product_model, lead.source, lead.page_url],
  );
  res.json({ ok: true });
});

export default router;
