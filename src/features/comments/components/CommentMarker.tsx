"use client";

import { MessageSquare, MessageSquareCheck, MessageSquarePlus } from "lucide-react";

import { cn } from "@/lib/utils";
import { OPEN_BADGE, RESOLVED_BADGE } from "../styles";
import type { TargetCounts } from "../threads";

type CommentMarkerProps = {
  counts: TargetCounts | undefined;
  canComment: boolean;
  /** What it's about, for screen readers and the tooltip, e.g. "Row 2 (EVID) · Derivation". */
  label: string;
  onOpen: () => void;
  /** Where it sits in the cell, instead of the top right corner. */
  className?: string;
};

/**
 * In a cell's corner: the number of open threads (red), a teal check when they're all resolved, or
 * (for people who can comment) an "add comment" button shown on hover or keyboard focus.
 * The cell needs `relative` and `group`.
 */
export function CommentMarker({ counts, canComment, label, onOpen, className }: CommentMarkerProps) {
  const open = counts?.open ?? 0;
  const total = counts?.total ?? 0;
  if (total === 0 && !canComment) return null;

  const name =
    open > 0
      ? `${open} open ${open === 1 ? "comment" : "comments"} on ${label}`
      : total > 0
        ? `All comments resolved on ${label}`
        : `Comment on ${label}`;
  return (
    <button
      type="button"
      // Not a click or key on the cell (which would start editing it in the editor)
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      aria-label={name}
      title={name}
      className={cn(
        "absolute top-0.5 right-0.5 inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-md px-1 text-xs font-medium tabular-nums transition-opacity",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        open > 0
          ? OPEN_BADGE
          : total > 0
            ? RESOLVED_BADGE
            : "bg-background text-muted-foreground opacity-0 shadow-sm group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-100",
        className,
      )}
    >
      {total === 0 ? (
        <MessageSquarePlus className="size-3.5" aria-hidden />
      ) : open > 0 ? (
        <MessageSquare className="size-3" aria-hidden />
      ) : (
        <MessageSquareCheck className="size-3.5" aria-hidden />
      )}
      {open > 0 && open}
    </button>
  );
}
