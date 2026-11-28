"use client";

import { useProgrammingListAssignments } from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, SpecVersionRead } from "@/api/generated/models";
import { VERSION_STATUSES } from "../labels";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Where the version stands in review, e.g. "In review · 2 reviewers". */
export function reviewText(version: SpecVersionRead): string {
  const label = VERSION_STATUSES[version.status].label;
  const latest = version.reviews?.at(-1);
  if (version.status !== "in_review" || !latest) return label;
  const asked = latest.reviewers.length + (latest.invited?.length ?? 0);
  return `${label} · ${plural(asked, "reviewer", "reviewers")}`;
}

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

/** The version in a few numbers, on one compact line above its tabs. */
export function VersionStats({ version, openThreads }: { version: SpecVersionRead; openThreads: number }) {
  const approved = version.status === "approved";
  const assignments = useProgrammingListAssignments(version.spec.id, version.number, {
    query: { enabled: approved },
  });
  const stats = [
    { label: "Variables", value: version.rows.length },
    { label: "Columns", value: version.columns.length },
    { label: "Source datasets", value: version.sources.length },
    { label: "Open comments", value: openThreads },
    { label: "Review", value: reviewText(version) },
    ...(approved && assignments.data ? [{ label: "Programming", value: programmingText(assignments.data) }] : []),
  ];

  return (
    <dl
      aria-label="Statistics"
      className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 rounded-xl border bg-card px-4 py-2.5 text-sm"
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
