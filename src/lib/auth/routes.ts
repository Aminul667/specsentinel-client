/**
 * Which pages need a signed-in user and which are only for signed-out visitors.
 * Used by src/proxy.ts (server) and the RedirectIfSignedIn / RequireSignedIn guards
 * (browser). Keep in sync with `config.matcher` in src/proxy.ts (Next.js needs a
 * literal there).
 */

/** Sign-in/sign-up pages: signed-in users are sent away from them. */
export const AUTH_ROUTES = [
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
] as const;

/** The signed-in area: signed-out visitors are sent to /login?next=... */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/projects",
  "/studies",
  "/specs",
  "/settings",
  "/admin",
] as const;

export const SIGN_IN_PATH = "/login";

/**
 * Set by the API while a session exists ("1"; no credentials inside). Lets the
 * frontend's server tell signed-in from signed-out visitors. The 15-minute access
 * cookie can't be used for that: sessions last much longer.
 */
export const SESSION_HINT_COOKIE = "signedIn";

const matches = (pathname: string, route: string) =>
  pathname === route || pathname.startsWith(`${route}/`);

export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => matches(pathname, route));
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((route) => matches(pathname, route));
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

/** /login?next=<where they wanted to go> */
export function signInUrl(nextPath: string): string {
  return `${SIGN_IN_PATH}?${new URLSearchParams({ next: nextPath })}`;
}
