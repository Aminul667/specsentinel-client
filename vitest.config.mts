import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Component and logic tests in a simulated browser (jsdom): `pnpm test`
export default defineConfig({
  plugins: [react()],
  // The "@/" alias, as in tsconfig.json
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // Tests that type with userEvent take a few seconds when every file runs in parallel
    testTimeout: 15_000,
    // Tests never call the API; src/env.ts just needs a valid address to load
    env: { NEXT_PUBLIC_API_URL: "http://localhost:8000" },
  },
});
