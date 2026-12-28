// Runs the database scripts against Neon instead of the local database.
//   npm run db:setup:neon   (migrate + seed)
//   npm run db:migrate:neon | db:seed:neon | db:check:neon | db:export:neon | admin:unlock:neon
// Reads NEON_DATABASE_URL from .env. Never prints it.
import "dotenv/config";
import { spawnSync } from "node:child_process";

const STEPS = new Set(["migrate", "seed", "check", "export", "admin-unlock"]);
const steps = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const flags = process.argv.slice(2).filter((a) => a.startsWith("--")); // e.g. --force, --check
if (!steps.length || steps.some((s) => !STEPS.has(s))) {
  console.error(`Usage: node server/db/neon.js ${[...STEPS].join("|")} [...]`);
  process.exit(1);
}
if (!process.env.NEON_DATABASE_URL) {
  console.error("NEON_DATABASE_URL is not set in .env.");
  process.exit(1);
}

let url;
try {
  url = new URL(process.env.NEON_DATABASE_URL);
} catch {
  console.error("NEON_DATABASE_URL is not a valid address.");
  process.exit(1);
}
// Neon's pooled address ("-pooler" in the host) goes through PgBouncer, which can't hold the lock
// the migration uses. Scripts connect to the direct address instead: the same host without "-pooler".
// The website (Vercel) keeps using the pooled address.
url.hostname = url.hostname.replace("-pooler.", ".");

// The child scripts load .env too, but dotenv never overwrites a variable that is already set.
const env = { ...process.env, DATABASE_URL: url.href, DATABASE_SSL: "require" };
for (const step of steps) {
  console.log(`\n=== Neon: ${step} ===`);
  const run = spawnSync(process.execPath, [`server/db/${step}.js`, ...flags], { stdio: "inherit", env });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
