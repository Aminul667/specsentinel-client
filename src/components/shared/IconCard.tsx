import type { LucideIcon } from "lucide-react";

import { IconSquare } from "@/components/shared/StatTile";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type IconCardItem = {
  icon: LucideIcon;
  title: string;
  text: string;
  /** A small badge after the title ("Coming"). */
  badge?: string;
  /** Overrides the grid's icon tint for this card. */
  tint?: string;
};

type IconCardGridProps = {
  items: IconCardItem[];
  /** The icons' tint, e.g. `bg-primary/10 text-primary`. */
  tint: string;
  className?: string;
};

/** Small cards in a grid, each a tinted icon, a title and a sentence (the public pages' points). */
export function IconCardGrid({ items, tint, className }: IconCardGridProps) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <li key={item.title} className="flex gap-3 rounded-xl border bg-card p-4 shadow-xs">
          <IconSquare icon={item.icon} tint={item.tint ?? tint} />
          <div className="grid content-start gap-1">
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              {item.title}
              {item.badge && (
                <Badge variant="secondary" className="text-xs">
                  {item.badge}
                </Badge>
              )}
            </h3>
            <p className="text-sm text-pretty text-muted-foreground">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
