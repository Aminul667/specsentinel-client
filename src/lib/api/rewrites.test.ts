import { describe, expect, it } from "vitest";

import { apiRewrites } from "./rewrites";

describe("apiRewrites", () => {
  it("forwards the API's paths to the target", () => {
    expect(apiRewrites("https://api.example.vercel.app/")).toEqual([
      { source: "/v1/:path*", destination: "https://api.example.vercel.app/v1/:path*" },
      { source: "/health", destination: "https://api.example.vercel.app/health" },
      { source: "/health/:path*", destination: "https://api.example.vercel.app/health/:path*" },
    ]);
  });

  it("forwards nothing without a target", () => {
    expect(apiRewrites(undefined)).toEqual([]);
  });
});
