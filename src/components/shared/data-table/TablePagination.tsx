"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import type { PageMeta } from "@/api/generated/models";
import { Button } from "@/components/ui/button";

type TablePaginationProps = {
  meta: PageMeta;
  /** Plural noun for the count, e.g. "projects". */
  noun: string;
  onPageChange: (page: number) => void;
};

/** "Showing 1–20 of 54 projects" with Previous / Next, under a table. */
export function TablePagination({ meta, noun, onPageChange }: TablePaginationProps) {
  const first = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const last = Math.min(meta.page * meta.limit, meta.total);

  return (
    <nav
      aria-label="Pages"
      className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm text-muted-foreground"
    >
      <span className="tabular-nums" aria-live="polite">
        Showing {first}–{last} of {meta.total} {noun}
      </span>
      {meta.totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onPageChange(meta.page - 1)} disabled={meta.page <= 1}>
            <ChevronLeft aria-hidden />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(meta.page + 1)}
            disabled={meta.page >= meta.totalPages}
          >
            Next
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}
    </nav>
  );
}
