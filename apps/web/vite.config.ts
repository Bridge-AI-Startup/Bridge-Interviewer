import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // The interview page is lazy-loaded; its chunk holds the editor and voice SDK.
  build: { chunkSizeWarningLimit: 800 },
  server: {
    // WEB_PORT and API_PROXY let a second copy of the app run beside the usual one.
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { "/api": process.env.API_PROXY ?? "http://127.0.0.1:4000" },
  },
});
