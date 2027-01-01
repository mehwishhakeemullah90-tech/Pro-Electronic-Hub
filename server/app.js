// Builds the Express app. It does not listen on a port: server/index.js does that locally,
// and api/index.js hands it to Vercel as a serverless function.
import cors from "cors";
import express from "express";
import adminRouter from "./admin/routes.js";
import pool from "./db/pool.js";
import HttpError from "./lib/httpError.js";
import { ALLOWED_ORIGINS } from "./lib/origins.js";
import categoriesRouter from "./routes/categories.js";
import leadsRouter from "./routes/leads.js";
import priceListRouter from "./routes/priceList.js";
import { featuredRouter, productsRouter } from "./routes/products.js";

const app = express();
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  next();
});
// The site itself calls /api on its own domain, which needs no CORS. Cross-site browsers may only read (GET).
app.use(cors({ origin: (origin, done) => done(null, ALLOWED_ORIGINS.has(origin)), methods: ["GET"] }));

// Public catalogue answers may be cached by Vercel's CDN for a minute, which keeps database use low:
// after an edit or re-seed, the public site shows the new data within about a minute.
// Health and admin answers are never cached.
app.use("/api", (req, res, next) => {
  const noCache = req.path === "/health" || req.path === "/leads" || req.path === "/admin" || req.path.startsWith("/admin/");
  if (noCache) {
    res.set("Cache-Control", "no-store");
  } else {
    // Browsers check back every time (a cheap 304 when nothing changed), so a visitor never sees an old price
    // from their own cache. Only Vercel's CDN keeps a copy, for a minute (Vercel removes this header).
    res.set("Cache-Control", "public, no-cache");
    res.set("Vercel-CDN-Cache-Control", "max-age=60, stale-while-revalidate=600");
  }
  next();
});

// Admin panel API (signed-in admin only, see server/admin/). The public routes below stay read-only.
app.use("/api/admin", adminRouter);

// GET /api/health – is the database reachable, and how many products does it have?
app.get("/api/health", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM products");
    res.json({ ok: true, db: "connected", products: rows[0].n });
  } catch (err) {
    console.error("Health check failed:", err.message);
    // "not configured": DATABASE_URL is missing or wrong in the settings (the log names it, never its value).
    res.status(503).json({ ok: false, db: err.code === "DB_NOT_CONFIGURED" ? "not configured" : "disconnected" });
  }
});

app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/featured", featuredRouter);
app.use("/api/price-list", priceListRouter);
// The only public write: customers from the WhatsApp and contact forms (see server/routes/leads.js).
app.use("/api/leads", leadsRouter);

// Unknown /api address
app.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found.")));

// Every error ends here: a short JSON message for the client, full details only in the server log.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  res.set("Cache-Control", "no-store"); // never cache an error
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // Express's own client errors, such as a badly encoded address
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: "Bad request." });
  // Lead requests carry names and phone numbers: log only the error text (never the request or error details).
  const leadRequest = req.path === "/api/leads" || req.path.startsWith("/api/admin/leads");
  // The leads tables are not in this database yet (migration 003 has not been run on it).
  if (err.code === "42P01" && (leadRequest || /relation "lead/.test(err.message))) {
    console.error(`${req.method} ${req.path} failed: ${err.message}`);
    return res.status(503).json({ error: "The database is missing the leads table: run migration 003 (npm run db:migrate, or db:migrate:neon for Neon)." });
  }
  if (leadRequest) {
    console.error(`${req.method} ${req.path} failed: ${err.code ?? ""} ${err.message}`);
    return res.status(500).json({ error: "Something went wrong on the server." });
  }
  // The admin tables are not in this database yet (migration 002 has not been run on it).
  if (err.code === "42P01" && req.path.startsWith("/api/admin")) {
    console.error(`${req.method} ${req.originalUrl} failed: ${err.message}`);
    return res.status(503).json({ error: "The database is missing the admin tables: run migration 002 (npm run db:migrate, or db:migrate:neon for Neon)." });
  }
  console.error(`${req.method} ${req.originalUrl} failed:`, err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

export default app;
