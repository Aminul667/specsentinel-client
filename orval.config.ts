import { defineConfig } from "orval";

/**
 * Generates the API layer from the backend's OpenAPI description:
 *
 *   pnpm gen:api
 *
 * Reads the running backend by default. Point OPENAPI_URL at another source
 * (staging URL or a downloaded openapi.json) to generate without it.
 * Output goes to src/api/generated/ — never edit those files by hand.
 */
const input = process.env.OPENAPI_URL ?? "http://localhost:8000/openapi.json";

export default defineConfig({
  // Types, fetch functions and TanStack Query hooks, one folder per API tag
  api: {
    input: { target: input },
    output: {
      mode: "tags-split",
      target: "src/api/generated/endpoints",
      schemas: "src/api/generated/models",
      client: "react-query",
      httpClient: "fetch",
      clean: true,
      override: {
        mutator: { path: "src/lib/api/fetcher.ts", name: "apiFetch" },
        // Return the response data directly (errors are thrown as ApiError)
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
  // Zod schemas with the backend's validation rules, for forms
  apiZod: {
    input: { target: input },
    output: {
      mode: "tags-split",
      target: "src/api/generated/zod",
      client: "zod",
      fileExtension: ".zod.ts",
      clean: true,
    },
  },
});
