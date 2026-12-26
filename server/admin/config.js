// Admin settings come only from environment variables (.env locally, Vercel settings in production).
// The values are never logged; only the names of missing ones are.
const BCRYPT_HASH = /^\$2[aby]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$/;

let cached;
export function adminConfig() {
  if (cached) return cached;
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();
  const sessionSecret = process.env.SESSION_SECRET || "";
  const missing = [];
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) missing.push("ADMIN_EMAIL");
  if (!BCRYPT_HASH.test(passwordHash)) missing.push("ADMIN_PASSWORD_HASH");
  if (sessionSecret.length < 32) missing.push("SESSION_SECRET (at least 32 characters)");
  if (missing.length) {
    console.error(`Admin panel is off: set ${missing.join(", ")}.`);
    return (cached = { ok: false });
  }
  return (cached = { ok: true, email, passwordHash, sessionSecret });
}
