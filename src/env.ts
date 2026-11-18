import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Validated environment variables. Add new ones here (and to .env.example) and
 * import `env` instead of reading `process.env` directly. A missing or invalid
 * value fails at startup/build with a clear message.
 */
export const env = createEnv({
  client: {
    // Base URL of specsentinel-server, e.g. http://localhost:8000 (no /v1)
    NEXT_PUBLIC_API_URL: z.url(),
  },
  runtimeEnv: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
});
