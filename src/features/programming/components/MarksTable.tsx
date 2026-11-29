"use client";

import { Layers, NotebookPen, SquareActivity } from "lucide-react";

import type { RowGroupRead, RowMarkRead, RowStatus, SpecColumn, SpecRow } from "@/api/generated/models";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DOCUMENT_CELL, DocumentValue } from "@/features/specs/components/SpecDocument";
import { cn } from "@/lib/utils";
import { colorValue, rowTint, STATUSES } from "../marks";
import { StatusBadge } from "./StatusParts";

export type Mark = Pick<RowMarkRead, "status" | "color" | "note" | "groupId">;

type MarksTableProps = {
  /** For screen readers: what this table is. */
  caption: string;
  columns: SpecColumn[];
  /** The rows to show, each with its number in the specification. */
  rows: { row: SpecRow; number: number }[];
  markOf: (rowId: string) => Mark;
  selected: Set<string>;
  /** Select (or, when all of them are, unselect) these rows. */
  onToggleAll: (rowIds: string[]) => void;
  /** A click on a row; `order` is this table's row order, for Shift ranges. */
  onRowClick: (rowId: string, shift: boolean, order: string[]) => void;
  onRowContextMenu: (rowId: string) => void;
  /** Shows each grouped row's group by its number (the full table). */
  groupOf?: (groupId: string) => RowGroupRead | undefined;
};

/**
 * A workspace table: the specification's columns for some of its rows (all of them, or a
 * group's), each row showing its colour, its status as a coloured edge, and an indicator by
 * its number opening status and note. Fits the page width (long text wraps); the header row
 * sticks under the top bar while the page scrolls.
 */
export function MarksTable({
  caption,
  columns,
  rows,
  markOf,
  selected,
  onToggleAll,
  onRowClick,
  onRowContextMenu,
  groupOf,
}: MarksTableProps) {
  const order = rows.map(({ row }) => row.id);
  const allSelected = order.length > 0 && order.every((id) => selected.has(id));
  const someSelected = order.some((id) => selected.has(id));

  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      {/* Sticky cells lose collapsed borders, so the shadow draws the line under the header */}
      <thead className="sticky top-(--topbar-height) z-10 shadow-[0_1px_0_var(--color-border)]">
        <tr>
          <th scope="col" className={cn(DOCUMENT_CELL, "w-10 bg-muted")}>
            <Checkbox
              aria-label={allSelected ? "Unselect these rows" : "Select every row here"}
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={() => onToggleAll(order)}
            />
          </th>
          <th scope="col" className={cn(DOCUMENT_CELL, "w-16 bg-muted text-left text-muted-foreground")}>
            #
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
            <td colSpan={columns.length + 2} className={cn(DOCUMENT_CELL, "text-muted-foreground")}>
              No rows.
            </td>
          </tr>
        ) : (
          rows.map(({ row, number }) => {
            const mark = markOf(row.id);
            const isSelected = selected.has(row.id);
            const tint = rowTint(mark.color);
            const group = mark.groupId ? groupOf?.(mark.groupId) : undefined;
            return (
              <tr
                key={row.id}
                style={tint.style}
                aria-selected={isSelected}
                onClick={(event) => onRowClick(row.id, event.shiftKey, order)}
                onContextMenu={() => onRowContextMenu(row.id)}
                className={cn(
                  "cursor-pointer",
                  tint.className,
                  isSelected && "outline-2 -outline-offset-2 outline-primary",
                )}
              >
                <td className={cn(DOCUMENT_CELL, "border-l-4", STATUSES[mark.status].edge)}>
                  <Checkbox
                    aria-label={`Select row ${number}`}
                    checked={isSelected}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRowClick(row.id, event.shiftKey, order);
                    }}
                  />
                </td>
                {/* On a coloured row the number takes the row's dark text, in both themes */}
                <td className={cn(DOCUMENT_CELL, !mark.color && "text-muted-foreground", "tabular-nums")}>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    {number}
                    <RowInfo number={number} status={mark.status} note={mark.note} />
                    {group && <GroupMarker group={group} />}
                  </span>
                </td>
                {columns.map((column) => (
                  <td key={column.id} className={DOCUMENT_CELL}>
                    <DocumentValue column={column} value={row.values[column.id] ?? ""} />
                  </td>
                ))}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

/** The markers by a row's number (status, note, group): the outline in the colour, the inside a light fill of it. */
const ICON_FILL = 0.25;

/** Beside a grouped row's status dot: the group icon in the group's colour; hover or focus shows its name. */
function GroupMarker({ group }: { group: RowGroupRead }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          tabIndex={0}
          aria-label={`Group: ${group.name}`}
          style={{ color: colorValue(group.color) }}
          className="inline-flex cursor-help rounded-sm p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Layers className="size-3.5" fill="currentColor" fillOpacity={ICON_FILL} aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent>{group.name}</TooltipContent>
    </Tooltip>
  );
}

type RowInfoProps = { number: number; status: RowStatus; note: string | null };

/**
 * Beside a row's number: the status icon in its status's colour and a note icon, opening its status and
 * note. Nothing for a row that's To do without a note. Clicking it doesn't select the row.
 */
function RowInfo({ number, status, note }: RowInfoProps) {
  if (status === "todo" && !note) return null;
  const label = `Row ${number}: ${STATUSES[status].label}${note ? ", with a note" : ""}`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={(event) => event.stopPropagation()}
          className="flex items-center gap-1 rounded-sm p-0.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {status !== "todo" && (
            <SquareActivity
              className={cn("size-3.5", STATUSES[status].icon)}
              fill="currentColor"
              fillOpacity={ICON_FILL}
              aria-hidden
            />
          )}
          {note && (
            <NotebookPen className="size-3.5 text-row-note" fill="currentColor" fillOpacity={ICON_FILL} aria-hidden />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-72 gap-2" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Row {number}</span>
          <StatusBadge status={status} />
        </div>
        {note ? (
          <p className="text-sm whitespace-pre-line text-pretty">{note}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No note.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
