// Admin sign-in: sessions, the login lockout and CSRF protection.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import pool from "../db/pool.js";
import HttpError from "../lib/httpError.js";
import { isSameSiteRequest } from "../lib/origins.js";
import { adminConfig } from "./config.js";

const COOKIE = "__Host-peh_admin"; // __Host-: only sent to this exact site, over HTTPS, for every path
const SESSION_HOURS = 8;
const LOCK_MINUTES = 15;
const MAX_FAILURES = 5; // per IP address
const MAX_FAILURES_ALL = 30; // all addresses together, against attacks spread over many addresses

// bcrypt hash of random text nobody knows. Checked when the email is wrong,
// so a wrong email takes as long as a wrong password and reveals nothing.
const DUMMY_HASH = "$2b$12$jbr2Nwm05lqXrveQs/Pf6ejNybqFBnpCpFNQ9JsTSgCmiyTmQMpXe";

const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";
const LOCKED_ERROR = `Too many failed sign-in attempts. Please try again in ${LOCK_MINUTES} minutes.`;

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const sign = (secret, value) => createHmac("sha256", secret).update(value).digest("base64url");
function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function config() {
  const cfg = adminConfig();
  if (!cfg.ok) throw new HttpError(503, cfg.message); // names the missing settings, never their values
  return cfg;
}

const csrfFor = (cfg, token) => sign(cfg.sessionSecret, `csrf:${token}`);

function cookie(value, maxAgeSeconds) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

function readCookie(req) {
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return null;
}

// The visitor's address. On Vercel the platform sets x-forwarded-for itself; locally the header
// could be faked, so the real connection address is used instead.
function clientIp(req) {
  if (process.env.VERCEL) return (req.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  return req.socket.remoteAddress || "unknown";
}

// The signed-in session for this request, or null.
async function findSession(req, cfg) {
  const raw = readCookie(req);
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  const token = raw.slice(0, dot);
  if (dot < 1 || !safeEqual(raw.slice(dot + 1), sign(cfg.sessionSecret, token))) return null;
  const { rows } = await pool.query("SELECT expires_at FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()", [sha256(token)]);
  return rows.length ? { token, tokenHash: sha256(token), expiresAt: rows[0].expires_at } : null;
}

// Counts this attempt before the password is checked, so many guesses sent at the same moment
// can't slip past the limit. Returns true if this address (or everyone) is locked out.
async function countAttempt(keys) {
  const { rows } = await pool.query(
    `INSERT INTO admin_login_attempts AS a (key, failures, window_start)
     SELECT k, 1, now() FROM unnest($1::text[]) AS k
     ON CONFLICT (key) DO UPDATE SET
       failures = CASE WHEN a.window_start < now() - make_interval(mins => $2) AND (a.locked_until IS NULL OR a.locked_until <= now())
                       THEN 1 ELSE a.failures + 1 END,
       window_start = CASE WHEN a.window_start < now() - make_interval(mins => $2) AND (a.locked_until IS NULL OR a.locked_until <= now())
                           THEN now() ELSE a.window_start END
     RETURNING key, failures, locked_until > now() AS locked`,
    [keys.map((k) => k.key), LOCK_MINUTES],
  );
  return rows.some((r) => r.locked || r.failures > keys.find((k) => k.key === r.key).max);
}

// After a wrong password: lock any key that has reached its limit.
async function lockIfNeeded(keys) {
  for (const { key, max } of keys) {
    await pool.query(
      "UPDATE admin_login_attempts SET locked_until = now() + make_interval(mins => $3) WHERE key = $1 AND failures >= $2 AND (locked_until IS NULL OR locked_until <= now())",
      [key, max, LOCK_MINUTES],
    );
  }
}

// POST /api/admin/login  { email, password }
export async function login(req, res) {
  const cfg = config();
  if (!isSameSiteRequest(req)) throw new HttpError(403, "Request blocked. Reload the page and try again.");
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 200) {
    throw new HttpError(400, "Enter your email and password.");
  }

  const keys = [
    { key: `ip:${clientIp(req)}`, max: MAX_FAILURES },
    { key: "all", max: MAX_FAILURES_ALL },
  ];
  if (await countAttempt(keys)) {
    await lockIfNeeded(keys);
    res.set("Retry-After", String(LOCK_MINUTES * 60));
    throw new HttpError(429, LOCKED_ERROR);
  }

  const emailOk = safeEqual(sha256(email.trim().toLowerCase()), sha256(cfg.email));
  const passwordOk = await bcrypt.compare(password, emailOk ? cfg.passwordHash : DUMMY_HASH);
  if (!emailOk || !passwordOk) {
    await lockIfNeeded(keys);
    throw new HttpError(401, GENERIC_LOGIN_ERROR);
  }

  await pool.query("DELETE FROM admin_login_attempts WHERE key = ANY($1)", [keys.map((k) => k.key)]);
  await pool.query("DELETE FROM admin_sessions WHERE expires_at <= now()"); // tidy up old sessions
  const token = randomBytes(32).toString("base64url");
  const { rows: [session] } = await pool.query(
    "INSERT INTO admin_sessions (token_hash, expires_at) VALUES ($1, now() + make_interval(hours => $2)) RETURNING expires_at",
    [sha256(token), SESSION_HOURS],
  );
  await pool.query("INSERT INTO admin_audit_log (action, details) VALUES ('admin.login', $1)", [{ ip: clientIp(req) }]);
  res.append("Set-Cookie", cookie(`${token}.${sign(cfg.sessionSecret, token)}`, SESSION_HOURS * 3600));
  res.json({ authenticated: true, email: cfg.email, csrfToken: csrfFor(cfg, token), expiresAt: session.expires_at });
}

// POST /api/admin/logout – ends the session in the database and removes the cookie.
export async function logout(req, res) {
  const cfg = config();
  if (!isSameSiteRequest(req)) throw new HttpError(403, "Request blocked. Reload the page and try again.");
  const session = await findSession(req, cfg);
  if (session) await pool.query("DELETE FROM admin_sessions WHERE token_hash = $1", [session.tokenHash]);
  res.append("Set-Cookie", cookie("", 0));
  res.json({ authenticated: false });
}

// GET /api/admin/session – who is signed in, plus the CSRF token for write requests.
export async function sessionInfo(req, res) {
  const cfg = adminConfig();
  if (!cfg.ok) return res.json({ authenticated: false, configured: false, message: cfg.message, missing: cfg.missing });
  const session = await findSession(req, cfg);
  if (!session) return res.json({ authenticated: false, configured: true });
  res.json({ authenticated: true, configured: true, email: cfg.email, csrfToken: csrfFor(cfg, session.token), expiresAt: session.expiresAt });
}

// Guards every other /api/admin route: a valid session, and for writes a same-site Origin plus the CSRF token.
export async function requireAdmin(req, _res, next) {
  const cfg = config();
  const session = await findSession(req, cfg);
  if (!session) throw new HttpError(401, "Please sign in again.");
  if (!["GET", "HEAD"].includes(req.method)) {
    if (!isSameSiteRequest(req) || !safeEqual(req.get("x-csrf-token") || "", csrfFor(cfg, session.token))) {
      throw new HttpError(403, "Request blocked. Reload the page and try again.");
    }
  }
  req.admin = session;
  next();
}
