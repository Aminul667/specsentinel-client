"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { signInUrl } from "@/lib/auth/routes";
import { useMe } from "../hooks/useMe";

/**
 * Browser-side guard for the signed-in area (the server side is src/proxy.ts).
 * Catches sessions that ended mid-visit: when the user turns out to be null
 * (signed out elsewhere, session revoked), it sends them to /login?next=<this page>.
 *
 * It always renders its children: the page itself must be part of the prerendered
 * shell (Next.js instant navigation), so pages show their own loading state while
 * the user loads instead of being swapped for a spinner here.
 */
export function RequireSignedIn({ children }: { children: React.ReactNode }) {
  const { data: user, isPending } = useMe();
  const router = useRouter();

  // The current URL is read only when redirecting (not while rendering), so this works
  // on dynamic routes like /projects/[id] without a Suspense boundary.
  useEffect(() => {
    if (!isPending && !user) {
      router.replace(signInUrl(`${window.location.pathname}${window.location.search}`));
    }
  }, [isPending, user, router]);

  return children;
}
