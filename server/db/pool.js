// One shared connection pool for the whole API, scripts included.
import pg from "pg";
import HttpError from "../lib/httpError.js";

// A value pasted into Vercel or .env with quotes around it still works.
const unquote = (v) => (v || "").trim().replace(/^(['"])(.*)\1$/, "$2").trim();

// Reads DATABASE_URL / DATABASE_SSL. Returns { settings } or { problem }: a short message that names
// the setting but never shows its value (the address contains the password).
function readSettings() {
  const raw = unquote(process.env.DATABASE_URL);
  const DATABASE_SSL = unquote(process.env.DATABASE_SSL) || "auto";
  if (!raw) return { problem: "DATABASE_URL is missing" };

  let url;
  try {
    url = new URL(raw);
  } catch {
    return { problem: "DATABASE_URL is not a valid address (paste only the address that starts with postgresql://, and URL-encode special characters in the password)" };
  }
  if (!/^postgres(ql)?:$/.test(url.protocol)) {
    return { problem: "DATABASE_URL is not a valid address (it must start with postgresql://)" };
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
  const SSL_MODES = {
    off: false,
    require: { rejectUnauthorized: true },
    "no-verify": { rejectUnauthorized: false },
  };
  let ssl = DATABASE_SSL;
  if (ssl === "auto") ssl = sslmode === "disable" ? "off" : sslmode ? "require" : LOCAL_HOSTS.has(url.hostname) ? "off" : "require";
  if (!(ssl in SSL_MODES)) return { problem: `DATABASE_SSL must be one of: auto, ${Object.keys(SSL_MODES).join(", ")}` };

  return {
    settings: {
      connectionString: url.href,
      ssl: SSL_MODES[ssl],
      enableChannelBinding: channelBinding === "require" || channelBinding === "prefer",
    },
  };
}

// On Vercel every function instance has its own pool, so keep it small and let idle connections go quickly.
const serverless = Boolean(process.env.VERCEL);
const { settings, problem } = readSettings();

let pool;
if (settings) {
  pool = new pg.Pool({
    ...settings,
    max: Number(process.env.DATABASE_POOL_MAX) || (serverless ? 2 : 10),
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: serverless ? 5_000 : 30_000,
  });
  // A dropped idle connection must not crash the server; the pool replaces it.
  pool.on("error", (err) => console.error("PostgreSQL pool error:", err.message));
} else if (serverless) {
  // On Vercel, a missing or wrong setting must not crash the whole function (that only shows Vercel's
  // generic error page). Every database call answers with a clear 503 instead, and the log says why.
  console.error(`Database is not configured: ${problem}.`);
  const fail = () => Promise.reject(Object.assign(new HttpError(503, `Database is not configured: ${problem}.`), { code: "DB_NOT_CONFIGURED" }));
  pool = { query: fail, connect: fail, end: async () => {}, on: () => {} };
} else {
  // Locally (scripts and npm run server), stop straight away with the reason.
  throw new Error(`Database is not configured: ${problem}. Copy .env.example to .env and fill it in.`);
}

export default pool;
