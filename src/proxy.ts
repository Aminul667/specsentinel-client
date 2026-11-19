import { type NextRequest, NextResponse } from "next/server";

import { safeRedirectPath } from "@/lib/auth/redirect";
import {
  isAllowedWhileSignedIn,
  isAuthRoute,
  isProtectedRoute,
  SESSION_HINT_COOKIE,
  signInUrl,
} from "@/lib/auth/routes";

/**
 * Runs on the server before pages render, using the API's `signedIn` session-hint
 * cookie (it never sees or decodes tokens):
 *  - signed-out visitors opening the signed-in area go to /login?next=<page>
 *  - signed-in users opening sign-in/sign-up pages go to ?next= (or the dashboard)
 *
 * This is navigation only; the API checks every request. The browser guards
 * (RequireSignedIn, RedirectIfSignedIn) cover sessions that end mid-visit.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const signedIn = request.cookies.get(SESSION_HINT_COOKIE)?.value === "1";

  if (isProtectedRoute(pathname) && !signedIn) {
    return NextResponse.redirect(new URL(signInUrl(`${pathname}${search}`), request.url));
  }

  if (isAuthRoute(pathname) && signedIn && !isAllowedWhileSignedIn(pathname, searchParams)) {
    return NextResponse.redirect(new URL(safeRedirectPath(searchParams.get("next")), request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Same lists as AUTH_ROUTES and PROTECTED_PREFIXES in src/lib/auth/routes.ts
  matcher: [
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password",
    "/dashboard/:path*",
    "/projects/:path*",
    "/studies/:path*",
    "/specs/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
