import { useEffect } from "react";

import type { SpecColumn, SpecVersionRead } from "@/api/generated/models";
import { CommentMarker } from "@/features/comments/components/CommentMarker";
import { type CommentTarget, targetKey, targetLabel } from "@/features/comments/threads";
import type { useVersionComments } from "@/features/comments/useVersionComments";
import { cn } from "@/lib/utils";
import { ROW_NUMBER_COLUMN } from "../content";
import { RichTextView } from "../richText";

/** Above this many columns, the table's text gets smaller so it still fits the page. */
const SMALL_TEXT_FROM_COLUMNS = 8;
/** The "#" column's share of the page width (%), and the weight of a column without a set width. */
const ROW_NUMBER_SHARE = 4;
const AUTOMATIC_WIDTH = 200;

/**
 * The specification as a document, the way it reads in Word / PDF / Excel: the text before
 * the table, the table, the text after, in reading order. The table fits the page width:
 * columns share it and long text wraps in its cell (nothing is cut off, no side scrolling).
 */
type DocumentComments = Pick<
  ReturnType<typeof useVersionComments>,
  "counts" | "canComment" | "selected" | "linked" | "openPanel"
>;

export function SpecDocument({ version, comments }: { version: SpecVersionRead; comments?: DocumentComments }) {
  const { columns, rows, textBefore, textAfter } = version;
  const small = columns.length > SMALL_TEXT_FROM_COLUMNS;
  // Widths set in the editor are kept as proportions of the page (automatic ones count as average)
  const weights = columns.map((column) => column.width ?? AUTOMATIC_WIDTH);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const columnShare = (column: SpecColumn) => ((column.width ?? AUTOMATIC_WIDTH) / total) * (100 - ROW_NUMBER_SHARE);
  // With comments: room for the marker in each cell's corner, the selected cell highlighted,
  // and a linked thread's cell (a notification's) outlined too
  const is = (other: CommentTarget | null | undefined, target: CommentTarget) =>
    Boolean(other && targetKey(other) === targetKey(target));
  const commentCell = (target: CommentTarget) =>
    comments &&
    cn(
      "group relative scroll-mt-24 pr-6",
      is(comments.selected, target) && "bg-accent",
      is(comments.linked, target) && "ring-2 ring-primary ring-inset",
    );
  // A linked thread: bring its cell into view (once per link)
  const linkedKey = comments?.linked ? targetKey(comments.linked) : null;
  useEffect(() => {
    if (!linkedKey) return;
    document.querySelector(`[data-comment-target="${CSS.escape(linkedKey)}"]`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [linkedKey]);
  const marker = (target: CommentTarget) =>
    comments && (
      <CommentMarker
        counts={comments.counts.get(targetKey(target))}
        canComment={comments.canComment}
        label={targetLabel(version, target)}
        onOpen={() => comments.openPanel(target)}
      />
    );

  return (
    <article className="grid gap-6" aria-label={`${version.label} as a document`}>
      {textBefore && <RichTextView value={textBefore} />}

      {columns.length === 0 ? (
        <p className="text-sm text-muted-foreground">The table has no columns yet.</p>
      ) : (
        <table className={cn("w-full table-fixed border-collapse", small ? "text-xs" : "text-sm")}>
          <caption className="sr-only">
            Specification table: {columns.length} columns, {rows.length} rows
          </caption>
          <colgroup>
            <col style={{ width: `${ROW_NUMBER_SHARE}%` }} />
            {columns.map((column) => (
              <col key={column.id} style={{ width: `${columnShare(column)}%` }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={cn(DOCUMENT_CELL, "bg-muted text-left font-semibold text-muted-foreground")}>
                {ROW_NUMBER_COLUMN}
              </th>
              {columns.map((column) => (
                <th key={column.id} scope="col" className={cn(DOCUMENT_CELL, "bg-muted text-left font-semibold")}>
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className={cn(DOCUMENT_CELL, "text-muted-foreground")}>
                  No rows yet.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={row.id}>
                  <td
                    data-comment-target={targetKey({ rowId: row.id, columnId: null })}
                    className={cn(
                      DOCUMENT_CELL,
                      "text-muted-foreground tabular-nums",
                      commentCell({ rowId: row.id, columnId: null }),
                    )}
                  >
                    {index + 1}
                    {marker({ rowId: row.id, columnId: null })}
                  </td>
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      data-comment-target={targetKey({ rowId: row.id, columnId: column.id })}
                      className={cn(DOCUMENT_CELL, commentCell({ rowId: row.id, columnId: column.id }))}
                    >
                      <DocumentValue column={column} value={row.values[column.id] ?? ""} />
                      {marker({ rowId: row.id, columnId: column.id })}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {textAfter && <RichTextView value={textAfter} />}
    </article>
  );
}

/** A cell of the document's table (also used by the comparison of versions). */
export const DOCUMENT_CELL = "border border-border px-2 py-1.5 align-top break-words";

/** A cell's full value, as in a document: text with its line breaks, rich text formatted, a status as text. */
export function DocumentValue({ column, value }: { column: SpecColumn; value: string }) {
  if (!value) return null;
  if (column.type === "rich_text") return <RichTextView value={value} />;
  return <span className="whitespace-pre-wrap">{value}</span>;
}
