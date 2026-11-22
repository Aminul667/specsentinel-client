import { defineConfig, devices } from "@playwright/test";

/**
 * Real-browser tests (`pnpm test:e2e`), run against the dev servers, which must be running:
 * the client (`pnpm dev`, port 3000) and the API (`uv run poe dev`, port 8000). Each run
 * signs up a throwaway account (e2e-…@example.test) and deletes the project it creates.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  // The dev server compiles a page the first time it's opened, which can take a while
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
