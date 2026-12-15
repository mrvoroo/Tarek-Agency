import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" so the same build works under /console on agency-core, on a Vercel preview, or as a static artifact.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  server: { port: 5174, proxy: { "/console/api": "http://localhost:8080" } },
  build: { target: "es2022", chunkSizeWarningLimit: 900 },
});
