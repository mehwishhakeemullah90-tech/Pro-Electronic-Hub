// npm run admin:verify – checks, on this computer only, that your password matches your hash
// and that the email you type is the one in ADMIN_EMAIL. Nothing is sent anywhere or saved,
// and the password and hash are never shown. It answers only MATCH or NO MATCH.
import bcrypt from "bcryptjs";
import { hashProblem, normalizeEmail, normalizeHash } from "./config.js";
import { ask } from "./prompt.js";

const say = (s) => process.stdout.write(`${s}\n`);

async function main() {
  process.stderr.write("Paste or type each answer and press Enter. The password and hash stay hidden.\n\n");
  const typedEmail = await ask("Email you type on the sign-in page: ");
  const settingEmail = await ask("ADMIN_EMAIL exactly as saved in Vercel (Enter to skip): ");
  const password = await ask("Password (hidden): ", { hidden: true });
  const rawHash = await ask("ADMIN_PASSWORD_HASH exactly as saved in Vercel (hidden): ", { hidden: true });
  say("");

  if (settingEmail.trim()) {
    say(`Email:    ${normalizeEmail(typedEmail) === normalizeEmail(settingEmail) ? "MATCH" : "NO MATCH (the sign-in email must be the same as ADMIN_EMAIL; spaces and capital letters don't matter)"}`);
  }

  const hash = normalizeHash(rawHash);
  const problem = hashProblem(hash);
  if (problem) {
    say(`Hash:     NOT USABLE: ${problem}.`);
    say("Password: NO MATCH (fix the hash first: run npm run admin:hash again and paste the whole line)");
    process.exitCode = 1;
    return;
  }
  if (hash !== rawHash) say("Hash:     OK (it had extra quotes, spaces, line breaks or \\ signs; the server removes those)");
  else say("Hash:     OK");

  const ok = await bcrypt.compare(password, hash);
  say(`Password: ${ok ? "MATCH" : "NO MATCH (this password does not belong to this hash)"}`);
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
