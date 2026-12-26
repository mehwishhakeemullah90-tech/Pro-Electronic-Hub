// One shared connection pool for the whole API, scripts included.
import pg from "pg";

const { DATABASE_URL, DATABASE_SSL = "auto" } = process.env;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

let url;
try {
  url = new URL(DATABASE_URL);
} catch {
  // Never include the address itself in the message: it contains the password.
  throw new Error("DATABASE_URL is not a valid address. URL-encode special characters in the password.");
}

// SSL is decided here, not by pg: sslmode/channel_binding are read and then removed from the address,
// so pg can't override this choice (or warn about it).
const sslmode = url.searchParams.get("sslmode");
const channelBinding = url.searchParams.get("channel_binding");
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");

// DATABASE_SSL:
//   auto (default): follows sslmode in the address; otherwise on for any host except this computer
//   off:            no SSL (local PostgreSQL)
//   require:        SSL with the certificate checked (Neon and other cloud databases)
//   no-verify:      SSL without checking the certificate (only if your host needs it)
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
function sslSetting() {
  if (DATABASE_SSL !== "auto") return DATABASE_SSL;
  if (sslmode === "disable") return "off";
  if (sslmode) return "require";
  return LOCAL_HOSTS.has(url.hostname) ? "off" : "require";
}
const SSL_MODES = {
  off: false,
  require: { rejectUnauthorized: true },
  "no-verify": { rejectUnauthorized: false },
};
const ssl = sslSetting();
if (!(ssl in SSL_MODES)) {
  throw new Error(`DATABASE_SSL must be one of: auto, ${Object.keys(SSL_MODES).join(", ")}`);
}

// On Vercel every function instance has its own pool, so keep it small and let idle connections go quickly.
const serverless = Boolean(process.env.VERCEL);

const pool = new pg.Pool({
  connectionString: url.href,
  ssl: SSL_MODES[ssl],
  enableChannelBinding: channelBinding === "require" || channelBinding === "prefer",
  max: Number(process.env.DATABASE_POOL_MAX) || (serverless ? 2 : 10),
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: serverless ? 5_000 : 30_000,
});

// A dropped idle connection must not crash the server; the pool replaces it.
pool.on("error", (err) => console.error("PostgreSQL pool error:", err.message));

export default pool;
