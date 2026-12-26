import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // During `npm run dev`, /api requests go to the local API (npm run server).
  server: {
    proxy: { "/api": "http://localhost:4001" },
  },
});
