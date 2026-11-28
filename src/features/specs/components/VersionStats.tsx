"use client";

import { BadgeCheck, Briefcase, Columns3, FileText, type LucideIcon, MessageSquare, Rows3 } from "lucide-react";

import { useProgrammingListAssignments } from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, SpecVersionRead } from "@/api/generated/models";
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

/** The version's name, status and statistics as six tiles (three by two), in a box of the version header. */
export function VersionStats({ version, openThreads, titleId }: VersionStatsProps) {
  const approved = version.status === "approved";
  const assignments = useProgrammingListAssignments(version.spec.id, version.number, {
    query: { enabled: approved },
  });
  const tiles: Tile[] = [
    {
      label: "Name",
      icon: FileText,
      value: (
        <h2 id={titleId} title={version.label} className="truncate font-mono text-sm font-semibold">
          {version.label}
        </h2>
      ),
    },
    { label: "Version status", icon: BadgeCheck, value: <SpecStatusBadge status={version.status} /> },
    { label: "Variables", icon: Rows3, value: version.rows.length },
    { label: "Columns", icon: Columns3, value: version.columns.length },
    { label: "Open comments", icon: MessageSquare, value: openThreads },
    {
      label: "Programming",
      icon: Briefcase,
      value: approved ? (
        assignments.data ? (
          programmingText(assignments.data)
        ) : (
          "…"
        )
      ) : (
        <span title="Only approved versions have programmers" className="text-muted-foreground">
          —
        </span>
      ),
    },
  ];

  return (
    <dl
      aria-label="Statistics"
      className="grid grid-cols-2 content-start gap-2 rounded-lg border bg-muted/30 p-3 sm:grid-cols-3"
    >
      {tiles.map(({ label, icon: Icon, value }) => (
        // An icon in a soft circle on the left; the label above the value, each on one line
        <div
          key={label}
          className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 rounded-lg border bg-card px-3 py-2.5 shadow-xs"
        >
          <dt className="contents">
            <span className="row-span-2 grid size-8 place-items-center rounded-full bg-accent text-accent-foreground">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="truncate text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {label}
            </span>
          </dt>
          <dd className="min-w-0 truncate text-sm font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Tile = { label: string; icon: LucideIcon; value: React.ReactNode };
