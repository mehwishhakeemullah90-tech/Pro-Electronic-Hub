// Builds the Express app. It does not listen on a port: server/index.js does that locally,
// and a host such as Vercel can import this file directly later.
import cors from "cors";
import express from "express";
import pool from "./db/pool.js";
import HttpError from "./lib/httpError.js";
import categoriesRouter from "./routes/categories.js";
import { featuredRouter, productsRouter } from "./routes/products.js";

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: "http://localhost:5173", methods: ["GET"] }));

// GET /api/health – is the database reachable, and how many products does it have?
app.get("/api/health", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM products");
    res.json({ ok: true, db: "connected", products: rows[0].n });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(503).json({ ok: false, db: "disconnected" });
  }
});

app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/featured", featuredRouter);

// Unknown /api address
app.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found.")));

// Every error ends here: a short JSON message for the client, full details only in the server log.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // Express's own client errors, such as a badly encoded address
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: "Bad request." });
  console.error(`${req.method} ${req.originalUrl} failed:`, err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

export default app;
