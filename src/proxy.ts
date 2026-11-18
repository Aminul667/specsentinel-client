import { type NextRequest, NextResponse } from "next/server";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { ACCESS_TOKEN_COOKIE, isAllowedWhileSignedIn } from "@/lib/auth/routes";

/**
 * Runs on the server before auth pages render: if the request carries the
 * access-token cookie, the user is signed in, so skip the page and go to
 * `?next=` (or home).
 *
 * This only checks that the cookie exists (it never decodes it); the API still
 * checks every request. Sessions that outlive the 15-minute access cookie are
 * caught in the browser by RedirectIfSignedIn.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (!request.cookies.has(ACCESS_TOKEN_COOKIE) || isAllowedWhileSignedIn(pathname, searchParams)) {
    return NextResponse.next();
  }

  const destination = safeRedirectPath(searchParams.get("next"));
  return NextResponse.redirect(new URL(destination, request.url));
}

export const config = {
  // Same list as AUTH_ROUTES in src/lib/auth/routes.ts (must be a literal here)
  matcher: ["/login", "/register", "/verify-email", "/forgot-password", "/reset-password"],
};
