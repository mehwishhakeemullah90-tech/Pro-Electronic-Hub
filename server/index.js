// Local start only: npm run server
import "dotenv/config"; // first, so DATABASE_URL is set before the pool is created
import app from "./app.js";
import pool from "./db/pool.js";

const PORT = Number(process.env.PORT) || 4001; // 4000 is taken by the "Local" app on this PC
const server = app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}/api/health`));

// Close cleanly on Ctrl+C or when the hosting platform stops the process.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => pool.end().finally(() => process.exit(0))));
}
