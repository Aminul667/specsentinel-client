"use client";

import { useProgrammingListAssignments } from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, SpecVersionRead } from "@/api/generated/models";
import { cn } from "@/lib/utils";
import { SpecStatusBadge } from "./Badges";

/**
 * How far programming is: for owners (who see counts) the main programmers' progress, the
 * slowest one's, since the dataset is done when all of them are; otherwise who's assigned.
 */
export function programmingText(assignments: AssignmentRead[]): string {
  if (assignments.length === 0) return "Nobody assigned";
  const main = assignments.filter((assignment) => assignment.role === "main_programmer");
  const counts = main.map((assignment) => assignment.counts).filter((counts) => counts !== null);
  if (main.length > 0 && counts.length === main.length) {
    const done = Math.min(...counts.map((count) => count.done));
    return `${done} of ${counts[0]?.total ?? 0} done`;
  }
  return `${assignments.length} assigned`;
}

type VersionStatsProps = {
  version: SpecVersionRead;
  openThreads: number;
  /** The id of the name's heading: the page's title (the header is labelled by it). */
  titleId: string;
};

/** The version's name, status and statistics as tiles, in a box of the version header. */
export function VersionStats({ version, openThreads, titleId }: VersionStatsProps) {
  const approved = version.status === "approved";
  const assignments = useProgrammingListAssignments(version.spec.id, version.number, {
    query: { enabled: approved },
  });
  const stats: { label: string; value: React.ReactNode }[] = [
    { label: "Variables", value: version.rows.length },
    { label: "Columns", value: version.columns.length },
    { label: "Open comments", value: openThreads },
    ...(approved && assignments.data ? [{ label: "Programming", value: programmingText(assignments.data) }] : []),
  ];

  return (
    <div className="grid grid-cols-2 content-start gap-2 rounded-lg border bg-muted/30 p-3 sm:grid-cols-3">
      <Tile label="Name" className="col-span-2">
        <h2 id={titleId} className="font-mono text-base font-semibold break-all">
          {version.label}
        </h2>
      </Tile>
      <Tile label="Version status">
        <SpecStatusBadge status={version.status} />
      </Tile>
      <dl aria-label="Statistics" className="contents">
        {stats.map((stat) => (
          <div key={stat.label} className={TILE}>
            <dt className={TILE_LABEL}>{stat.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const TILE = "grid content-start gap-1 rounded-md border bg-card px-3 py-2 shadow-xs";
const TILE_LABEL = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

/** One tile: a small label above its value. */
function Tile({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(TILE, className)}>
      <p className={TILE_LABEL}>{label}</p>
      {children}
    </div>
  );
}
