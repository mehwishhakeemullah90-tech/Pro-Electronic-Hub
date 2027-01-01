// /api/admin/leads/* – the Leads page. Mounted after requireAdmin, so every route needs the admin
// session, and every write (all of these are POST/PATCH/DELETE) also needs the CSRF token.
// Search words and filters are sent in the request body, not the address, so names and phone
// numbers never end up in Vercel's request logs. Nothing here logs lead details either.
import { Router } from "express";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { STATUSES } from "../lib/leads.js";
import * as v from "./validate.js";

const router = Router();
const PAGE_SIZE = 25;
const EXPORT_MAX = 10_000;

const COLUMNS = `id, name, phone, email, wants_offers, topic, product_id, product_model, source, page_url,
                 status, admin_note, created_at, updated_at`;

const audit = (client, action, details) =>
  client.query("INSERT INTO admin_audit_log (action, details) VALUES ($1, $2)", [action, details]);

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

function leadId(raw) {
  if (!/^\d{1,18}$/.test(raw)) throw new HttpError(404, "Lead not found.");
  return raw;
}

// Builds the WHERE clause for search + filters. Dates are whole days in Pakistan time.
function whereFrom(body) {
  const f = body && typeof body === "object" ? body : {};
  const params = [];
  const where = [];
  const param = (value) => `$${params.push(value)}`;

  const q = typeof f.q === "string" ? f.q.trim().slice(0, 100) : "";
  if (q) {
    const like = param(`%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const parts = [`name ILIKE ${like}`, `product_model ILIKE ${like}`, `coalesce(email, '') ILIKE ${like}`];
    let digits = q.replace(/\D/g, "");
    if (digits.length >= 3) {
      if (digits.startsWith("0")) digits = `92${digits.slice(1)}`; // 0300… is stored as +92300…
      parts.push(`phone LIKE ${param(`%${digits}%`)}`);
    }
    where.push(`(${parts.join(" OR ")})`);
  }
  if (f.status) {
    if (!STATUSES.includes(f.status)) throw new HttpError(400, "Unknown status.");
    where.push(`status = ${param(f.status)}`);
  }
  if (f.offers) {
    if (!["yes", "no"].includes(f.offers)) throw new HttpError(400, "Offers filter must be yes or no.");
    where.push(`wants_offers = ${param(f.offers === "yes")}`);
  }
  if (f.from) where.push(`created_at >= (${param(v.isoDate(f.from, "From date"))}::date)::timestamp AT TIME ZONE 'Asia/Karachi'`);
  if (f.to) where.push(`created_at < (${param(v.isoDate(f.to, "To date"))}::date + 1)::timestamp AT TIME ZONE 'Asia/Karachi'`);
  if (f.from && f.to && f.from > f.to) throw new HttpError(400, "The From date must be before the To date.");
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

// POST /api/admin/leads/search  { q, status, offers, from, to, page }
router.post("/search", async (req, res) => {
  const { sql, params } = whereFrom(req.body);
  const page = Number.isSafeInteger(req.body?.page) && req.body.page > 0 ? req.body.page : 1;
  const [{ rows }, { rows: [{ total }] }] = await Promise.all([
    pool.query(`SELECT ${COLUMNS} FROM leads ${sql} ORDER BY created_at DESC, id DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`, params),
    pool.query(`SELECT count(*)::int AS total FROM leads ${sql}`, params),
  ]);
  res.json({ leads: rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), page_size: PAGE_SIZE });
});

// CSV cell: quoted when needed, and text that a spreadsheet would run as a formula starts with '.
function cell(value) {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
// +923001234567 -> 0300 1234567 (keeps the leading 0 in Excel and can't be read as a formula)
const localPhone = (p) => `0${p.slice(3, 6)} ${p.slice(6)}`;

// POST /api/admin/leads/export  { same filters } -> { filename, csv } of every matching lead
router.post("/export", async (req, res) => {
  const { sql, params } = whereFrom(req.body);
  const { rows } = await pool.query(
    `SELECT ${COLUMNS}, to_char(created_at AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD HH24:MI') AS created_pk
     FROM leads ${sql} ORDER BY created_at DESC, id DESC LIMIT ${EXPORT_MAX}`,
    params,
  );
  const header = ["Date (Pakistan time)", "Name", "WhatsApp number", "Email", "Offers", "Product", "Topic", "Source", "Page", "Status", "Note"];
  const lines = rows.map((l) =>
    [l.created_pk, l.name, localPhone(l.phone), l.email, l.wants_offers ? "Yes" : "No", l.product_model, l.topic, l.source, l.page_url, l.status, l.admin_note]
      .map(cell)
      .join(","),
  );
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  res.json({ filename: `leads-${today}.csv`, count: rows.length, csv: `\uFEFF${[header.join(","), ...lines].join("\r\n")}\r\n` });
});

// PATCH /api/admin/leads/:id  { status?, admin_note? }
router.patch("/:id", async (req, res) => {
  const id = leadId(req.params.id);
  const body = req.body ?? {};
  const unknown = Object.keys(body).filter((k) => !["status", "admin_note"].includes(k));
  if (unknown.length) throw new HttpError(400, `These fields can't be changed here: ${unknown.join(", ")}.`);
  const next = {};
  if ("status" in body) {
    if (!STATUSES.includes(body.status)) throw new HttpError(400, "Status must be new, contacted or closed.");
    next.status = body.status;
  }
  if ("admin_note" in body) next.admin_note = v.text(body.admin_note, "Note", { max: 2000 });

  const lead = await transaction(async (client) => {
    const { rows: [cur] } = await client.query(`SELECT ${COLUMNS} FROM leads WHERE id = $1 FOR UPDATE`, [id]);
    if (!cur) throw new HttpError(404, "Lead not found. It may have been deleted.");
    const changed = Object.keys(next).filter((k) => next[k] !== cur[k]);
    if (!changed.length) return cur;
    const sets = changed.map((k, i) => `${k} = $${i + 2}`).join(", "); // column names come from the fixed list above
    const { rows: [updated] } = await client.query(`UPDATE leads SET ${sets} WHERE id = $1 RETURNING ${COLUMNS}`, [id, ...changed.map((k) => next[k])]);
    await audit(client, "lead.update", {
      lead_id: Number(id),
      changed,
      before: Object.fromEntries(changed.map((k) => [k, cur[k]])),
      after: Object.fromEntries(changed.map((k) => [k, next[k]])),
    });
    return updated;
  });
  res.json(lead);
});

// DELETE /api/admin/leads/:id – for when a customer asks to be removed.
// The audit log keeps only the lead's number, not the customer's details.
router.delete("/:id", async (req, res) => {
  const id = leadId(req.params.id);
  await transaction(async (client) => {
    const { rowCount } = await client.query("DELETE FROM leads WHERE id = $1", [id]);
    if (!rowCount) throw new HttpError(404, "Lead not found. It may have been deleted already.");
    await audit(client, "lead.delete", { lead_id: Number(id) });
  });
  res.json({ deleted: true });
});

// For the dashboard: how many leads are still "new". null when migration 003 has not run yet.
export async function newLeadsCount(db = pool) {
  const { rows: [r] } = await db.query("SELECT to_regclass('public.leads') IS NOT NULL AS ready");
  if (!r.ready) return null;
  const { rows: [c] } = await db.query("SELECT count(*)::int AS n FROM leads WHERE status = 'new'");
  return c.n;
}

export default router;
