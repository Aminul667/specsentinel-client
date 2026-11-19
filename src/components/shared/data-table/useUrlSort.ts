"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { SortOrder } from "./SortableTableHead";

/**
 * Table sorting kept in the URL (`?sort=code&order=asc`) so a sorted view can be shared.
 *
 * `columns` maps each sortable key to the direction used when that column is first clicked.
 * The default sort leaves the URL clean. Changing the sort goes back to page 1.
 * Must be used inside `<Suspense>` (it reads the URL).
 */
export function useUrlSort<K extends string>(columns: Record<K, SortOrder>, defaultKey: K) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isKey = (value: string | null): value is K => value !== null && Object.hasOwn(columns, value);
  const sortParam = searchParams.get("sort");
  const sortBy: K = isKey(sortParam) ? sortParam : defaultKey;
  const orderParam = searchParams.get("order");
  const sortOrder: SortOrder = orderParam === "asc" || orderParam === "desc" ? orderParam : columns[sortBy];

  const onSort = (key: string) => {
    if (!isKey(key)) return;
    const order: SortOrder = key === sortBy ? (sortOrder === "asc" ? "desc" : "asc") : columns[key];
    const isDefault = key === defaultKey && order === columns[defaultKey];
    const next = new URLSearchParams(searchParams.toString());
    if (isDefault) {
      next.delete("sort");
      next.delete("order");
    } else {
      next.set("sort", key);
      next.set("order", order);
    }
    next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  /** Spread onto every `SortableTableHead`. */
  const sortProps = { sortBy: sortBy as string, sortOrder, onSort };
  return { sortBy, sortOrder, sortProps };
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Sorts a list in the browser (for lists the API returns whole): text naturally ("1002" before "1010"). */
export function sortRows<T>(rows: readonly T[], value: (row: T) => string | number, order: SortOrder): T[] {
  const direction = order === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    const result =
      typeof left === "number" && typeof right === "number" ? left - right : collator.compare(String(left), String(right));
    return result * direction;
  });
}
