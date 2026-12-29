// Admin settings come only from environment variables (.env locally, Vercel settings in production).
// The values are never logged or sent anywhere; only the names of missing or wrong ones are.
const BCRYPT_HASH = /^\$2[aby]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$/;

// A value pasted into Vercel or .env with quotes around it still works.
const unquote = (v) => (v || "").trim().replace(/^(['"])(.*)\1$/s, "$2").trim();

// Email: spaces, quotes and capital letters don't matter.
export const normalizeEmail = (v) => unquote(v).replace(/\s+/g, "").toLowerCase();

// Hash: a bcrypt hash never contains spaces or line breaks, so any that crept in while pasting are
// removed, and so are quotes and the "\$" escapes some guides use for .env files.
export const normalizeHash = (v) => unquote(v).replace(/\s+/g, "").replace(/\\\$/g, "$").replace(/^(['"])(.*)\1$/, "$2");

// Why a (normalized) hash is not usable, or "" when it is fine. Never includes the hash itself.
export function hashProblem(hash) {
  if (!hash) return "it is empty";
  if (BCRYPT_HASH.test(hash)) return "";
  if (!hash.startsWith("$2")) {
    return hash.length < 40
      ? "it looks like a password, not a hash (paste the line printed by npm run admin:hash)"
      : `it does not start with $2b$ (the "$" signs may have been changed or removed while pasting)`;
  }
  if (hash.length < 60) return `it is cut off (${hash.length} characters instead of 60)`;
  if (hash.length > 60) return `it is too long (${hash.length} characters instead of 60; something extra was pasted with it)`;
  return "it contains characters a bcrypt hash cannot have";
}

// Joins problems into one sentence: "A is missing", "A and B are missing", "A is missing; B is too short".
function describe(problems) {
  const missing = problems.filter((p) => p.missing).map((p) => p.name);
  const other = problems.filter((p) => !p.missing).map((p) => p.text);
  const parts = [];
  if (missing.length === 1) parts.push(`${missing[0]} is missing`);
  if (missing.length > 1) parts.push(`${missing.slice(0, -1).join(", ")} and ${missing.at(-1)} are missing`);
  return [...parts, ...other].join("; ");
}

let cached;
export function adminConfig() {
  if (cached) return cached;
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const passwordHash = normalizeHash(process.env.ADMIN_PASSWORD_HASH);
  const sessionSecret = unquote(process.env.SESSION_SECRET);
  const problems = [];
  if (!email) problems.push({ name: "ADMIN_EMAIL", missing: true });
  else if (!/^[^\s@]+@[^\s@]+$/.test(email)) problems.push({ name: "ADMIN_EMAIL", text: "ADMIN_EMAIL is not a valid email address" });
  if (!passwordHash) problems.push({ name: "ADMIN_PASSWORD_HASH", missing: true });
  else if (hashProblem(passwordHash)) problems.push({ name: "ADMIN_PASSWORD_HASH", text: `ADMIN_PASSWORD_HASH is not a valid hash: ${hashProblem(passwordHash)}` });
  if (!sessionSecret) problems.push({ name: "SESSION_SECRET", missing: true });
  else if (sessionSecret.length < 32) problems.push({ name: "SESSION_SECRET", text: "SESSION_SECRET is too short (use npm run admin:secret)" });
  if (problems.length) {
    const message = `Admin is not configured: ${describe(problems)}.`;
    console.error(message);
    return (cached = { ok: false, message, missing: problems.map((p) => p.name) });
  }
  return (cached = { ok: true, email, passwordHash, sessionSecret });
}
