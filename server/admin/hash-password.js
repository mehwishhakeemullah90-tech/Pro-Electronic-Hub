// npm run admin:hash – asks for the admin password (typing is hidden) and prints only its bcrypt hash.
// Paste the hash into .env as ADMIN_PASSWORD_HASH=... and into Vercel's environment variables.
// The password itself is never stored or shown.
import bcrypt from "bcryptjs";
import { ask } from "./prompt.js";

const COST = 12;

async function main() {
  const password = await ask("New admin password (typing is hidden): ", { hidden: true });
  if (process.stdin.isTTY) {
    const again = await ask("Type it again: ", { hidden: true });
    if (password !== again) throw new Error("The two passwords are different. Nothing was created.");
  }
  const bytes = Buffer.byteLength(password, "utf8");
  if (password.length < 12) throw new Error("Use at least 12 characters.");
  if (bytes > 72) throw new Error("Use at most 72 characters (bcrypt ignores anything longer)."); // bcrypt limit
  if (password !== password.trim()) throw new Error("The password starts or ends with a space. Please choose one without.");
  process.stdout.write(`${await bcrypt.hash(password, COST)}\n`);
  if (process.stdin.isTTY) {
    process.stderr.write("Copy the line above (it starts with $2b$12$ and is 60 characters long)\n");
    process.stderr.write("into Vercel as ADMIN_PASSWORD_HASH, and into .env in single quotes. Check it with: npm run admin:verify\n");
  }
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
