"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type CollapsibleCardProps = {
  title: string;
  /** Shown before the title, e.g. a colour dot. */
  marker?: React.ReactNode;
  /** One line under the title, shown when open. */
  description?: string;
  /** A short summary shown in the bar when closed, e.g. "2 datasets". */
  summary?: React.ReactNode;
  defaultOpen?: boolean;
  /** Controls in the title bar (right side), shown while open, e.g. a view switch. */
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

/**
 * A card that shows only its title bar until clicked, then its content. Each one opens
 * and closes on its own (several can be open at once): not an accordion.
 */
export function CollapsibleCard({
  title,
  marker,
  description,
  summary,
  defaultOpen = false,
  actions,
  children,
  className,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <Card className={cn("gap-0 py-0", className)}>
      <div className="flex items-center gap-2 pr-3">
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen(!open)}
            className="flex w-full items-center gap-3 rounded-xl px-6 py-4 text-left outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {marker}
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="text-base font-semibold">{title}</span>
              {!open && summary && <span className="truncate text-sm text-muted-foreground">{summary}</span>}
            </span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </button>
        </h3>
        {open && actions}
      </div>
      <div id={contentId} role="region" aria-label={title} hidden={!open}>
        <CardContent className="grid gap-4 pb-6">
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
          {children}
        </CardContent>
      </div>
    </Card>
  );
}
