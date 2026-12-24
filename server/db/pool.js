// One shared connection pool for the whole API, scripts included.
import pg from "pg";

const { DATABASE_URL, DATABASE_SSL = "off" } = process.env;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

// DATABASE_SSL: "off" (local), "require" (cloud, e.g. Neon: certificate checked),
// or "no-verify" (encrypted, certificate not checked; only if your host needs it).
const SSL_MODES = {
  off: false,
  require: { rejectUnauthorized: true },
  "no-verify": { rejectUnauthorized: false },
};
if (!(DATABASE_SSL in SSL_MODES)) {
  throw new Error(`DATABASE_SSL must be one of: ${Object.keys(SSL_MODES).join(", ")}`);
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: SSL_MODES[DATABASE_SSL],
  max: Number(process.env.DATABASE_POOL_MAX) || 10,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
});

// A dropped idle connection must not crash the server; the pool replaces it.
pool.on("error", (err) => console.error("PostgreSQL pool error:", err.message));

export default pool;
