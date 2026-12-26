// Runs every server/db/migrations/*.sql file not yet applied, in name order.
// Each file runs in its own transaction and is recorded in schema_migrations, so running again is safe.
import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import pool from "./pool.js";

const DIR = new URL("./migrations/", import.meta.url);
const LOCK_ID = 7_352_001; // any fixed number: stops two migrations running at once

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query("SELECT filename FROM schema_migrations");
    const done = new Set(rows.map((r) => r.filename));
    const files = (await readdir(DIR)).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();

    let applied = 0;
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = await readFile(new URL(file, DIR), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${file} failed, nothing from it was applied: ${err.message}`);
      }
      console.log(`Applied ${file}`);
      applied++;
    }
    console.log(applied ? `Done: ${applied} migration(s) applied.` : "Database is already up to date.");
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]).catch(() => {});
    client.release();
  }
}

migrate()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
