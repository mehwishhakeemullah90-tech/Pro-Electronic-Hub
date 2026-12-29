// npm run admin:secret – prints a new random SESSION_SECRET (64 characters).
// Paste it into .env and Vercel. Changing it later signs everyone out.
import { randomBytes } from "node:crypto";

process.stdout.write(`${randomBytes(48).toString("base64url")}\n`);
