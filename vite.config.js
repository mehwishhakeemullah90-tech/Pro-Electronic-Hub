import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // During `npm run dev`, /api requests go to the local API (npm run server).
  server: {
    // changeOrigin: false keeps the browser's Host header, so the admin's same-site check works on any local port.
    proxy: { "/api": { target: "http://localhost:4001", changeOrigin: false } },
  },
});
