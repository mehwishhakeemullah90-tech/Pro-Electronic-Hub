// Vercel serverless function. vercel.json sends every /api/... request here,
// and the Express app in server/app.js answers it. For local use run `npm run server` instead.
// DATABASE_URL comes from the Vercel project settings (Environment Variables).
import app from "../server/app.js";

export default app;
