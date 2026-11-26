"use client";

import { useQueryClient } from "@tanstack/react-query";
import { StickyNote } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  getProgrammingGetMyWorkspaceQueryKey,
  useProgrammingUpdateMyMarks,
} from "@/api/generated/endpoints/programming/programming";
import type { MarksUpdate, MyWorkspaceRead, RowMarkRead, RowStatus, SpecVersionRead } from "@/api/generated/models";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DOCUMENT_CELL, DocumentValue } from "@/features/specs/components/SpecDocument";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { nextSelection, rowTint, STATUSES } from "../marks";
import { MarksMenu } from "./MarksMenu";
import { StatusBadge } from "./StatusParts";

/**
 * Your own workspace on an approved version: its table, where you select rows (click, or
 * Shift-click for a range) and right-click them to set their status, colour or note. Each row
 * shows its colour, its status as a coloured edge, and an indicator by its number opening its
 * status and note. Private to you.
 */
export function WorkspaceTable({ version, workspace }: { version: SpecVersionRead; workspace: MyWorkspaceRead }) {
  const queryClient = useQueryClient();
  const update = useProgrammingUpdateMyMarks();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);

  const marks = useMemo(() => new Map(workspace.marks.map((mark) => [mark.rowId, mark])), [workspace.marks]);
  const markOf = (rowId: string): Pick<RowMarkRead, "status" | "color" | "note"> =>
    marks.get(rowId) ?? { status: "todo", color: null, note: null };
  const rows = version.rows;
  const order = rows.map((row) => row.id);
  const allShown = rows.length > 0 && rows.every((row) => selected.has(row.id));

  const click = (rowId: string, shift: boolean) => {
    setSelected((current) => nextSelection(current, order, rowId, anchor, shift));
    setAnchor(rowId);
  };

  /** Right-clicking a row outside the selection selects just that row, for the menu to act on. */
  const rightClick = (rowId: string) => {
    if (selected.has(rowId)) return;
    setSelected(new Set([rowId]));
    setAnchor(rowId);
  };

  const change = async (data: Omit<MarksUpdate, "rowIds">) => {
    try {
      const saved = await update.mutateAsync({
        specId: version.spec.id,
        number: version.number,
        data: { rowIds: [...selected], ...data },
      });
      queryClient.setQueryData(getProgrammingGetMyWorkspaceQueryKey(version.spec.id, version.number), saved);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      throw error;
    }
  };

  return (
    <div className="grid gap-4">
      {/* Scrolls both ways inside the screen so the header row stays in view */}
      <div className="max-h-[calc(100svh-6rem)] overflow-auto md:max-h-[calc(100svh-8rem)]">
        <table className="w-full min-w-max border-collapse text-sm">
          <caption className="sr-only">
            {version.label}: {version.rows.length} variables. Select rows, then right-click them to set their status,
            colour or note.
          </caption>
          {/* Sticky cells lose collapsed borders, so the shadow draws the line under the header */}
          <thead className="sticky top-0 z-10 shadow-[0_1px_0_var(--color-border)]">
            <tr>
              <th scope="col" className={cn(DOCUMENT_CELL, "w-10 bg-muted")}>
                <Checkbox
                  aria-label={allShown ? "Clear the selection" : "Select every row shown"}
                  checked={allShown ? true : selected.size > 0 ? "indeterminate" : false}
                  onCheckedChange={() => setSelected(allShown ? new Set() : new Set(order))}
                />
              </th>
              <th scope="col" className={cn(DOCUMENT_CELL, "w-16 bg-muted text-left text-muted-foreground")}>
                #
              </th>
              {version.columns.map((column) => (
                <th key={column.id} scope="col" className={cn(DOCUMENT_CELL, "bg-muted text-left font-semibold")}>
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <MarksMenu
            marks={[...selected].map(markOf)}
            disabled={rows.length === 0}
            onChange={change}
            onClearSelection={() => setSelected(new Set())}
          >
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={version.columns.length + 2} className={cn(DOCUMENT_CELL, "text-muted-foreground")}>
                    No rows.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const mark = markOf(row.id);
                  const isSelected = selected.has(row.id);
                  const tint = rowTint(mark.color);
                  const number = version.rows.indexOf(row) + 1;
                  return (
                    <tr
                      key={row.id}
                      style={tint.style}
                      aria-selected={isSelected}
                      onClick={(event) => click(row.id, event.shiftKey)}
                      onContextMenu={() => rightClick(row.id)}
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
                            click(row.id, event.shiftKey);
                          }}
                        />
                      </td>
                      <td className={cn(DOCUMENT_CELL, "text-muted-foreground tabular-nums")}>
                        <span className="flex items-center gap-1.5">
                          {number}
                          <RowInfo number={number} status={mark.status} note={mark.note} />
                        </span>
                      </td>
                      {version.columns.map((column) => (
                        <td key={column.id} className={DOCUMENT_CELL}>
                          <DocumentValue column={column} value={row.values[column.id] ?? ""} />
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </MarksMenu>
        </table>
      </div>
    </div>
  );
}

type RowInfoProps = { number: number; status: RowStatus; note: string | null };

/**
 * Beside a row's number: a dot in its status's colour and a note icon, opening its status and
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
          {status !== "todo" && <span className={cn("size-2.5 rounded-full", STATUSES[status].bar)} aria-hidden />}
          {note && <StickyNote className="size-3.5 text-muted-foreground" aria-hidden />}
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
