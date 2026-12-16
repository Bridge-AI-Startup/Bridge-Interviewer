import { defineConfig, devices } from "@playwright/test";

/** Runs against `npm run dev`: the sign-in emulator, the server and the web app. */
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Each service is awaited separately: the sign-in emulator starts slowest.
  webServer: [
    { command: "npm run dev:auth", url: "http://127.0.0.1:9099", reuseExistingServer: true, timeout: 120_000 },
    { command: "npm run dev:server", url: "http://127.0.0.1:4000/api/health", reuseExistingServer: true, timeout: 60_000 },
    { command: "npm run dev:web", url: "http://localhost:5173", reuseExistingServer: true, timeout: 60_000 },
  ],
});
