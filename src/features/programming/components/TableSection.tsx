"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";
import { colorValue } from "../marks";

type TableSectionProps = {
  title: string;
  rowCount: number;
  /** A group's colour (its name and the line under it); none: the neutral text colour. */
  color?: string;
  /** Controls at the right of the heading, e.g. a group's menu. */
  actions?: React.ReactNode;
  /** The table. */
  children: React.ReactNode;
};

/**
 * A workspace table under a heading: a chevron that collapses it, "Name (Rows n)", optional
 * controls, and a thick line beneath; the name and the line in the section's exact colour. Open at first. No box around
 * it, so the table's header row can stick under the top bar.
 */
export function TableSection({ title, rowCount, color, actions, children }: TableSectionProps) {
  const [open, setOpen] = useState(true);
  const contentId = useId();
  const value = color ? colorValue(color) : null;

  return (
    <section className="grid gap-3">
      <div
        className={cn("flex items-center gap-2 border-b-[3px] pb-1", !value && "border-foreground/70")}
        style={value ? { borderColor: value } : undefined}
      >
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen(!open)}
            className="flex max-w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-base font-semibold outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            style={value ? { color: value } : undefined}
          >
            <ChevronDown
              className={cn(
                "size-4 shrink-0 transition-transform motion-reduce:transition-none",
                !open && "-rotate-90",
              )}
              aria-hidden
            />
            <span className="truncate">{title}</span>
            <span className="shrink-0 font-normal tabular-nums">(Rows {rowCount})</span>
          </button>
        </h3>
        {actions}
      </div>
      <div id={contentId} role="region" aria-label={title} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
