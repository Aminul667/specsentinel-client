"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { isAllowedWhileSignedIn } from "@/lib/auth/routes";
import { useMe } from "../hooks/useMe";

/**
 * Browser-side half of "signed-in users can't open auth pages" (the server half
 * is src/proxy.ts). Needed when the short-lived access cookie has expired but the
 * session is still valid: /me refreshes it and returns the user.
 */
export function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  const { data: user } = useMe();
  const pathname = usePathname();
  const router = useRouter();

  // verify-email shows its own success screen after signing the user in
  const exempt = pathname === "/verify-email";

  useEffect(() => {
    if (!user || exempt) return;
    const params = new URLSearchParams(window.location.search);
    if (isAllowedWhileSignedIn(pathname, params)) return;
    router.replace(safeRedirectPath(params.get("next")));
  }, [user, exempt, pathname, router]);

  // Don't flash the form to someone who is being redirected
  if (user && !exempt) return null;
  return children;
}
