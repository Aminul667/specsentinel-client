/**
 * Forwarding the API through this site (Vercel, free plan): the browser calls this site's
 * /v1/* and /health, which go to the API project, so the API's cookies belong to this site's
 * domain. Without a target (locally, or with the API on its own subdomain) there's none.
 */
export function apiRewrites(target: string | undefined) {
  if (!target) return [];
  const api = target.replace(/\/$/, "");
  return [
    { source: "/v1/:path*", destination: `${api}/v1/:path*` },
    { source: "/health", destination: `${api}/health` },
    { source: "/health/:path*", destination: `${api}/health/:path*` },
  ];
}
