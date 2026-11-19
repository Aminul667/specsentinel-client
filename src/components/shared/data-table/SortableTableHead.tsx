"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortOrder = "asc" | "desc";

type SortableTableHeadProps = {
  label: string;
  /** The `sortBy` value the API expects for this column. */
  sortKey: string;
  sortBy: string;
  sortOrder: SortOrder;
  onSort: (sortKey: string) => void;
  className?: string;
  align?: "left" | "right";
};

/** A column header that sorts the table. The active column shows its direction and sets `aria-sort`. */
export function SortableTableHead({
  label,
  sortKey,
  sortBy,
  sortOrder,
  onSort,
  className,
  align = "left",
}: SortableTableHeadProps) {
  const active = sortBy === sortKey;
  const Icon = !active ? ChevronsUpDown : sortOrder === "asc" ? ArrowUp : ArrowDown;

  return (
    <TableHead
      aria-sort={active ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
      className={cn(align === "right" && "text-right", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "-mx-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
          active ? "text-foreground" : "text-muted-foreground",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-60")} aria-hidden />
      </button>
    </TableHead>
  );
}
