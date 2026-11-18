/**
 * Pages for signing in/up. Signed-in users are sent away from them, both by
 * src/proxy.ts (server) and RedirectIfSignedIn (browser).
 *
 * Keep in sync with `config.matcher` in src/proxy.ts (Next.js needs a literal there).
 */
export const AUTH_ROUTES = [
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
] as const;

/** Set by the API; httpOnly, so only the server (proxy) can see it. */
export const ACCESS_TOKEN_COOKIE = "accessToken";

export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

/**
 * Auth pages a signed-in user may still open.
 *
 * verify-email with a token: when email verification is optional, people are
 * signed in right after sign-up and verify later by clicking the emailed link.
 */
export function isAllowedWhileSignedIn(pathname: string, searchParams: URLSearchParams): boolean {
  return pathname === "/verify-email" && searchParams.has("token");
}
