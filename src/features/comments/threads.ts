import type { PersonRead, SpecVersionRead, ThreadRead } from "@/api/generated/models";

/** What a thread is about: a cell (`columnId` set) or a whole row. */
export type CommentTarget = { rowId: string; columnId: string | null };

export type ThreadFilter = "open" | "resolved" | "all";

export type TargetCounts = { open: number; total: number };

export const targetKey = (target: CommentTarget) => `${target.rowId}:${target.columnId ?? ""}`;

export const isOpen = (thread: ThreadRead) => thread.resolvedAt === null;

export const sameTarget = (thread: ThreadRead, target: CommentTarget) =>
  thread.rowId === target.rowId && thread.columnId === target.columnId;

/** How many threads (and open ones) each cell and row has. */
export function countByTarget(threads: ThreadRead[]): Map<string, TargetCounts> {
  const counts = new Map<string, TargetCounts>();
  for (const thread of threads) {
    const key = targetKey(thread);
    const count = counts.get(key) ?? { open: 0, total: 0 };
    counts.set(key, { open: count.open + (isOpen(thread) ? 1 : 0), total: count.total + 1 });
  }
  return counts;
}

export function filterThreads(threads: ThreadRead[], filter: ThreadFilter): ThreadRead[] {
  if (filter === "all") return threads;
  return threads.filter((thread) => isOpen(thread) === (filter === "open"));
}

type TableParts = Pick<SpecVersionRead, "rows" | "columns">;

/** e.g. "Row 3 (EVID)": its number, and its first column's value to recognise it. */
function rowLabel(version: TableParts, rowId: string): string {
  const index = version.rows.findIndex((row) => row.id === rowId);
  if (index === -1) return "Deleted row";
  const first = version.columns[0];
  const name = first ? version.rows[index]?.values[first.id]?.split("\n")[0]?.trim() : "";
  return name ? `Row ${index + 1} (${name.length > 24 ? `${name.slice(0, 24)}…` : name})` : `Row ${index + 1}`;
}

/** e.g. "Row 3 (EVID) · Derivation", or just the row for a comment on the whole row. */
export function targetLabel(version: TableParts, target: CommentTarget): string {
  const row = rowLabel(version, target.rowId);
  if (target.columnId === null) return row;
  const column = version.columns.find((item) => item.id === target.columnId);
  return `${row} · ${column?.name ?? "Deleted column"}`;
}

/**
 * Who a reply answers, @mentioned when the reply opens: the author of the latest comment that
 * isn't yours (null when every comment is yours, or their account is gone).
 */
export function replyTo(thread: ThreadRead, myId: string | undefined): PersonRead | null {
  const theirs = thread.comments.findLast((comment) => comment.author && comment.author.userId !== myId);
  return theirs?.author ?? null;
}
