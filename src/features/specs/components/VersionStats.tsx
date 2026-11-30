"use client";

import { Braces, Code, Layers, type LucideIcon, MessageSquare, Table2 } from "lucide-react";

import { useProgrammingListAssignments } from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, SpecVersionRead, StatusCounts } from "@/api/generated/models";
import { ProgressBar } from "@/features/programming/components/StatusParts";
import { cn } from "@/lib/utils";

/**
 * The main programmers' progress, as owners see it (they get counts): the slowest one's, since
 * the dataset is done when all of them are. Null when there's none to show.
 */
export function slowestMainProgress(assignments: AssignmentRead[]): StatusCounts | null {
  const counts = assignments
    .filter((assignment) => assignment.role === "main_programmer")
    .map((assignment) => assignment.counts);
  if (counts.length === 0 || counts.some((count) => count === null)) return null;
  return (counts as StatusCounts[]).reduce((slowest, count) => (count.done < slowest.done ? count : slowest));
}

/** Who's assigned, when the progress can't be shown. */
export function assignedText(assignments: AssignmentRead[]): string {
  return assignments.length === 0 ? "Nobody assigned yet" : `${assignments.length} assigned`;
}

// Each statistic's icon and tint (chart colours from the theme)
const CARDS: { label: string; icon: LucideIcon; tint: string }[] = [
  { label: "Variables", icon: Braces, tint: "bg-chart-1/12 text-chart-1" },
  { label: "Columns", icon: Table2, tint: "bg-chart-3/12 text-chart-3" },
  { label: "Source datasets", icon: Layers, tint: "bg-chart-2/15 text-chart-2" },
  { label: "Open comments", icon: MessageSquare, tint: "bg-chart-4/12 text-chart-4" },
];

/**
 * The version's statistics: four cards (variables, columns, source datasets, open comments), each
 * with a tinted icon and a big number.
 */
export function VersionStats({ version, openThreads }: { version: SpecVersionRead; openThreads: number }) {
  const values = [version.rows.length, version.columns.length, version.sources.length, openThreads];

  return (
    <dl aria-label="Statistics" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {CARDS.map(({ label, icon, tint }, index) => (
        <div key={label} className="flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-1.5 shadow-xs">
          <IconSquare icon={icon} tint={tint} />
          <div className="grid min-w-0">
            <dt className="truncate text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg leading-tight font-semibold tabular-nums">{values[index]}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/**
 * On an approved version, under the header's quick links: how far programming is (the slowest
 * main programmer's progress bar for owners, who's assigned for everyone else).
 */
export function ProgrammingProgress({ version }: { version: SpecVersionRead }) {
  const assignments = useProgrammingListAssignments(version.spec.id, version.number);
  const progress = assignments.data ? slowestMainProgress(assignments.data) : null;
  return (
    <dl aria-label="Programming" className="flex items-center gap-2.5 rounded-lg border bg-primary/5 px-2.5 py-1.5">
      <dt className="flex shrink-0 items-center gap-2 text-sm font-medium">
        <IconSquare icon={Code} tint="bg-primary/12 text-primary" />
        Programming
      </dt>
      <dd className="min-w-0 flex-1 border-l pl-2.5">
        {progress ? (
          <ProgressBar counts={progress} />
        ) : (
          <span className="text-sm font-medium">{assignments.data ? assignedText(assignments.data) : "…"}</span>
        )}
      </dd>
    </dl>
  );
}

/** A rounded square with an icon in a soft tint of its colour. */
function IconSquare({ icon: Icon, tint }: { icon: LucideIcon; tint: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-md", tint)} aria-hidden>
      <Icon className="size-4" />
    </span>
  );
}
