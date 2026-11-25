"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FilterTab<T extends string> = { value: T; label: string; count?: number };

type FilterTabsProps<T extends string> = {
  tabs: FilterTab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What's being filtered, for screen readers, e.g. "Show". */
  label?: string;
  className?: string;
};

/** A row of toggle buttons choosing one filter (e.g. Open / Resolved / All), with optional counts. */
export function FilterTabs<T extends string>({ tabs, value, onChange, label = "Show", className }: FilterTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-lg bg-muted p-1", className)}>
      {tabs.map((tab) => (
        <Button
          key={tab.value}
          variant="ghost"
          size="sm"
          aria-pressed={value === tab.value}
          className={cn("flex-1", value === tab.value && "bg-background shadow-sm hover:bg-background")}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.count !== undefined && <span className="text-muted-foreground tabular-nums">{tab.count}</span>}
        </Button>
      ))}
    </div>
  );
}
