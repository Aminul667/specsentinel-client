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
  server: {
    // Vercel (free plan): this site forwards /v1/* and /health to the API there, so both share
    // one domain (the sign-in cookies need it). Unset locally. See the server's docs/deployment.md
    API_PROXY_TARGET: z.url().optional(),
  },
  client: {
    // Base URL of specsentinel-server, e.g. http://localhost:8000 (no /v1); with
    // API_PROXY_TARGET, this site's own address
    NEXT_PUBLIC_API_URL: z.url(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    API_PROXY_TARGET: process.env.API_PROXY_TARGET,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
});
