// npm run admin:unlock        – clears the admin sign-in lock on the LOCAL database
// npm run admin:unlock:neon   – the same on Neon (the live and preview sites)
// Shows how many failed tries are counted and how long any lock still lasts, then asks you to
// type "yes" before clearing. Only the counters in admin_login_attempts are deleted (one audit-log
// line records it). IP addresses are not shown.
import "dotenv/config";
import pool from "./pool.js";
import { ask } from "../admin/prompt.js";

try {
  const { rows } = await pool.query(`
    SELECT key = 'all' AS everyone, failures,
           CASE WHEN locked_until > now() THEN ceil(extract(epoch FROM locked_until - now()) / 60)::int END AS minutes_left
    FROM admin_login_attempts ORDER BY key = 'all' DESC`);
  if (!rows.length) {
    console.log("No failed sign-in tries are counted, so nothing is locked. Nothing to clear.");
  } else {
    for (const r of rows) {
      const who = r.everyone ? "All addresses together" : "One address";
      const lock = r.minutes_left ? `LOCKED, unlocks by itself in ${r.minutes_left} min` : "not locked";
      console.log(`${who}: ${r.failures} failed ${r.failures === 1 ? "try" : "tries"}, ${lock}`);
    }
    const answer = await ask('\nClear these counters and any lock now? Type "yes" to confirm: ');
    if (answer.trim().toLowerCase() === "yes") {
      const { rowCount } = await pool.query("DELETE FROM admin_login_attempts");
      await pool.query("INSERT INTO admin_audit_log (action, details) VALUES ('admin.unlock', $1)", [{ cleared: rowCount }]);
      console.log(`Cleared ${rowCount} counter(s). You can sign in again now.`);
    } else {
      console.log("Nothing was changed.");
    }
  }
} catch (err) {
  if (err.code === "42P01") console.error("This database has no admin tables yet (run the db:migrate script first).");
  else console.error(`Could not clear the lock: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
