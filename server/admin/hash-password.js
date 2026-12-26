// npm run admin:hash – asks for the admin password (typing is hidden) and prints only its bcrypt hash.
// Paste the hash into .env as ADMIN_PASSWORD_HASH=... and into Vercel's environment variables.
// The password itself is never stored or shown.
import bcrypt from "bcryptjs";

const COST = 12;

function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stderr } = process;
    stderr.write(question);
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stderr.write("\n");
          return resolve(value);
        }
        if (ch === "\u0003") {
          stderr.write("\nCancelled.\n");
          process.exit(1);
        }
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

// Without a terminal (e.g. piped input), read the first line instead. Used only for automated checks.
async function readPiped() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  return data.split(/\r?\n/)[0];
}

async function main() {
  let password;
  if (process.stdin.isTTY) {
    password = await askHidden("New admin password (typing is hidden): ");
    const again = await askHidden("Type it again: ");
    if (password !== again) throw new Error("The two passwords are different. Nothing was created.");
  } else {
    password = await readPiped();
  }
  const bytes = Buffer.byteLength(password, "utf8");
  if (password.length < 12) throw new Error("Use at least 12 characters.");
  if (bytes > 72) throw new Error("Use at most 72 characters (bcrypt ignores anything longer)."); // bcrypt limit
  process.stdout.write(`${await bcrypt.hash(password, COST)}\n`);
  if (process.stdin.isTTY) process.stderr.write("Copy the line above into .env as ADMIN_PASSWORD_HASH= and into Vercel.\n");
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
