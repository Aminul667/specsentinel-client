import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** An icon on a soft tint of its colour, e.g. `bg-chart-1/12 text-chart-1`. */
export function IconSquare({ icon: Icon, tint }: { icon: LucideIcon; tint: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-md", tint)} aria-hidden>
      <Icon className="size-4" />
    </span>
  );
}

export type Stat = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  /** Icon tint: a chart colour, e.g. `bg-chart-1/12 text-chart-1`. */
  tint: string;
  /** Opens the list behind the number. */
  href?: string;
};

/** A row of small statistic tiles: a tinted icon, a label and a big number. */
export function StatTiles({ stats, label, className }: { stats: Stat[]; label: string; className?: string }) {
  return (
    <dl aria-label={label} className={cn("grid grid-cols-2 gap-2 lg:grid-cols-4", className)}>
      {stats.map((stat) => {
        const body = (
          <>
            <IconSquare icon={stat.icon} tint={stat.tint} />
            <div className="grid min-w-0">
              <dt className="truncate text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="text-lg leading-tight font-semibold tabular-nums">{stat.value}</dd>
            </div>
          </>
        );
        const tile = "flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-1.5 shadow-xs";
        return stat.href ? (
          <Link
            key={stat.label}
            href={stat.href}
            className={cn(tile, "outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring")}
          >
            {body}
          </Link>
        ) : (
          <div key={stat.label} className={tile}>
            {body}
          </div>
        );
      })}
    </dl>
  );
}
