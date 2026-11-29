import type { NextConfig } from "next";

import { apiRewrites } from "./src/lib/api/rewrites";
import { env } from "./src/env";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Vercel: the API through this site's own domain (nothing locally)
  rewrites: async () => apiRewrites(env.API_PROXY_TARGET),
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
