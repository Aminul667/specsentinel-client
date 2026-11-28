import type { RowStatus, StatusCounts } from "@/api/generated/models";
import { cn } from "@/lib/utils";
import { STATUS_ORDER, STATUSES } from "../marks";

/** A status as a small outlined badge: its text and border in the status's colour. */
export function StatusBadge({ status, className }: { status: RowStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUSES[status].badge,
        className,
      )}
    >
      {STATUSES[status].label}
    </span>
  );
}

const COUNT_OF: Record<RowStatus, keyof StatusCounts> = {
  todo: "todo",
  in_progress: "inProgress",
  done: "done",
  blocked: "blocked",
};

const countOf = (counts: StatusCounts, status: RowStatus) => counts[COUNT_OF[status]];

/** "18 of 42 done", and a bar split by status (To do is the empty part). */
export function ProgressBar({ counts, className }: { counts: StatusCounts; className?: string }) {
  const total = counts.total || 1;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <p className="text-sm">
        <span className="font-medium tabular-nums">
          {counts.done} of {counts.total}
        </span>{" "}
        done
        {counts.inProgress > 0 && <span className="text-muted-foreground"> · {counts.inProgress} in progress</span>}
        {counts.blocked > 0 && <span className="text-muted-foreground"> · {counts.blocked} blocked</span>}
      </p>
      <div
        className="flex h-2 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${counts.done} of ${counts.total} done, ${counts.inProgress} in progress, ${counts.blocked} blocked`}
      >
        {STATUS_ORDER.filter((status) => status !== "todo").map((status) => (
          <span
            key={status}
            className={cn("h-full", STATUSES[status].bar)}
            style={{ width: `${(countOf(counts, status) / total) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}
