import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Validated environment variables. Add new ones here (and to .env.example) and
 * import `env` instead of reading `process.env` directly. A missing or invalid
 * value fails at startup/build with a clear message.
 */
export const env = createEnv({
  // Set by Next.js: "development" under `pnpm dev`, "production" in builds, "test" in Vitest
  shared: {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  },
  client: {
    // Base URL of specsentinel-server, e.g. http://localhost:8000 (no /v1)
    NEXT_PUBLIC_API_URL: z.url(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
});
