"use client";

import { useEffect } from "react";

import { type Crumb, useSetCrumbs } from "@/components/app-shell/TopbarBreadcrumbs";

export type { Crumb };

/**
 * The page's place: "Projects / BX-100 / 1001 / SPEC-1001-PPK" (the last item is the page).
 * Shown in the top bar, not where it's rendered: it renders nothing itself.
 */
export function AppBreadcrumbs({ items }: { items: Crumb[] }) {
  const setCrumbs = useSetCrumbs();
  // By value: pages build a new list on every render
  const key = JSON.stringify(items);
  useEffect(() => {
    setCrumbs(JSON.parse(key) as Crumb[]);
    return () => setCrumbs(null);
  }, [key, setCrumbs]);
  return null;
}
