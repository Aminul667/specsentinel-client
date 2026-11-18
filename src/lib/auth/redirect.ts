/** Where people land after signing in or up, when no `next` is given. TODO: the dashboard. */
export const DEFAULT_AFTER_AUTH_PATH = "/";

/**
 * Returns `next` only if it's a path on this site, so a crafted link like
 * /login?next=https://evil.example can't send users elsewhere after sign-in.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback = DEFAULT_AFTER_AUTH_PATH,
): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
