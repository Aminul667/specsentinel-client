"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useDebouncedValue } from "@/hooks/useDebouncedValue";

/**
 * A server-paged list's state kept in the URL, so a view can be shared: the search (`?q=`,
 * typed into `search` and pushed to the URL after a pause), the page (`?page=`) and any
 * filters (`?status=`, `?role=`…). Changing the search or a filter goes back to page 1.
 * Must be used inside `<Suspense>` (it reads the URL).
 */
export function useUrlList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebouncedValue(search.trim());

  /** Set (or with null, remove) URL parameters; `keepPage` stays on the current page, `scroll` goes to the top. */
  const update = (changes: Record<string, string | null>, { keepPage = false, scroll = false } = {}) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    if (!keepPage) next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll });
  };

  // Push the debounced search into the URL (back to page 1)
  useEffect(() => {
    if (debouncedSearch === q) return;
    const next = new URLSearchParams(searchParams.toString());
    if (debouncedSearch) next.set("q", debouncedSearch);
    else next.delete("q");
    next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [debouncedSearch, q, pathname, router, searchParams]);

  return {
    q,
    page,
    search,
    setSearch,
    /** A filter's value in the URL, or null. */
    filter: (key: string) => searchParams.get(key),
    /** Set a filter (null removes it), back to page 1. */
    setFilter: (key: string, value: string | null) => update({ [key]: value }),
    goToPage: (target: number) =>
      update({ page: target > 1 ? String(target) : null }, { keepPage: true, scroll: true }),
    /** Clear the search and the given filters. */
    reset: (...filters: string[]) => {
      setSearch("");
      update({ q: null, ...Object.fromEntries(filters.map((key) => [key, null])) });
    },
  };
}
