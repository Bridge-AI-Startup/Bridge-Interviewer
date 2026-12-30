import { rmSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// public/animatic holds the launch video's rough-cut voices and music. Only the
// development-only /animatic pages play them, so they stay out of the built site.
const leaveOutAnimatic: Plugin = {
  name: "leave-out-animatic",
  apply: "build",
  closeBundle() {
    rmSync(fileURLToPath(new URL("./dist/animatic", import.meta.url)), { recursive: true, force: true });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), leaveOutAnimatic],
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
