import { defineConfig, devices } from "@playwright/test";

import { SHOT_SIZE } from "./src/features/guide/steps";

/**
 * The user guide's screenshots (`pnpm guide:screenshots`): walks through the app as a demo user
 * and saves public/images/guide/<shot>.jpg for each step in src/features/guide/steps.ts.
 * Needs the dev servers and Mailpit, like the browser tests, and a local database (it creates
 * throwaway accounts and deletes its demo project afterwards).
 */
export default defineConfig({
  testDir: "scripts/guide",
  timeout: 600_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    colorScheme: "light",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: SHOT_SIZE } }],
});
