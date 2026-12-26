// Websites allowed to call the API from a browser: local development, this deployment's own
// Vercel addresses (Vercel sets VERCEL_* automatically) and any extra domains in CORS_ORIGINS.
export const ALLOWED_ORIGINS = new Set(
  [
    "http://localhost:5173",
    ...["VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"].map((k) => process.env[k] && `https://${process.env[k]}`),
    ...(process.env.CORS_ORIGINS || "").split(","), // e.g. https://www.example.com
  ]
    .map((o) => o && o.trim().replace(/\/$/, ""))
    .filter(Boolean),
);

// True when a write request comes from this site itself (or an allowed origin).
// Browsers always send Origin on POST/PATCH, so a missing Origin is refused.
export function isSameSiteRequest(req) {
  const origin = req.get("origin");
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  let host;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const ownHost = (process.env.VERCEL && req.get("x-forwarded-host")) || req.get("host");
  return Boolean(ownHost) && host === ownHost;
}
