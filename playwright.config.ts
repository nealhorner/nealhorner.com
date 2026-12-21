import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Playwright starts these in order and waits for each to answer before the next, so the
  // fixture server is up before the build prerenders pages that fetch from it.
  webServer: [
    {
      // Fixed ocean stats, so the seafloor page's tests don't depend on what the pipeline
      // last published. `npm run test:live-data` checks the published files.
      command: "node e2e/fixture-server.ts 4174",
      url: "http://127.0.0.1:4174/stats.json",
      reuseExistingServer: false,
    },
    {
      // Tests run against the production build, which is what actually ships.
      command: "npm run build && npm run preview -- --port 4173 --strictPort",
      url: "http://localhost:4173",
      env: { VITE_OCEAN_STATS_BASE_URL: "http://127.0.0.1:4174" },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
