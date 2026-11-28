"use client";

import { useProgrammingListAssignments } from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, SpecVersionRead } from "@/api/generated/models";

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

/** The version in a few numbers, in a small box of the version header. */
export function VersionStats({ version, openThreads }: { version: SpecVersionRead; openThreads: number }) {
  const approved = version.status === "approved";
  const assignments = useProgrammingListAssignments(version.spec.id, version.number, {
    query: { enabled: approved },
  });
  const stats = [
    { label: "Variables", value: version.rows.length },
    { label: "Columns", value: version.columns.length },
    { label: "Open comments", value: openThreads },
    ...(approved && assignments.data ? [{ label: "Programming", value: programmingText(assignments.data) }] : []),
  ];

  return (
    <dl
      aria-label="Statistics"
      className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 rounded-lg border bg-muted/30 px-3 py-2.5 text-sm"
    >
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-baseline gap-1.5">
          <dt className="text-muted-foreground">{stat.label}</dt>
          <dd className="font-semibold tabular-nums">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
