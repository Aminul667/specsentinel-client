"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, StickyNote, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  getProgrammingGetMyWorkspaceQueryKey,
  useProgrammingUpdateMyMarks,
} from "@/api/generated/endpoints/programming/programming";
import type { MarksUpdate, MyWorkspaceRead, RowMarkRead, RowStatus, SpecVersionRead } from "@/api/generated/models";
import { FilterTabs } from "@/components/shared/FilterTabs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DOCUMENT_CELL, DocumentValue } from "@/features/specs/components/SpecDocument";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { nextSelection, rowTint, STATUS_ORDER, STATUSES } from "../marks";
import { ColorMenu } from "./ColorMenu";
import { NoteDialog } from "./NoteDialog";
import { countOf, ProgressBar, StatusBadge } from "./StatusParts";

type Filter = "all" | RowStatus;

/** The one value all the selected rows share (or the fallback when they differ). */
function shared<T>(values: T[], fallback: T): T {
  return values.length > 0 && values.every((value) => value === values[0]) ? values[0]! : fallback;
}

/**
 * Your own workspace on an approved version: its table, where you select rows and set their
 * status, colour and note. Private to you.
 */
export function WorkspaceTable({ version, workspace }: { version: SpecVersionRead; workspace: MyWorkspaceRead }) {
  const queryClient = useQueryClient();
  const update = useProgrammingUpdateMyMarks();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const marks = useMemo(() => new Map(workspace.marks.map((mark) => [mark.rowId, mark])), [workspace.marks]);
  const markOf = (rowId: string): Pick<RowMarkRead, "status" | "color" | "note"> =>
    marks.get(rowId) ?? { status: "todo", color: null, note: null };
  const rows = version.rows.filter((row) => filter === "all" || markOf(row.id).status === filter);
  const order = rows.map((row) => row.id);
  const picked = [...selected];
  const allShown = rows.length > 0 && rows.every((row) => selected.has(row.id));

  const change = async (data: Omit<MarksUpdate, "rowIds">) => {
    try {
      const saved = await update.mutateAsync({
        specId: version.spec.id,
        number: version.number,
        data: { rowIds: picked, ...data },
      });
      queryClient.setQueryData(getProgrammingGetMyWorkspaceQueryKey(version.spec.id, version.number), saved);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const click = (rowId: string, shift: boolean) => {
    setSelected((current) => nextSelection(current, order, rowId, anchor, shift));
    setAnchor(rowId);
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl border bg-card p-4">
        <ProgressBar counts={workspace.counts} />
        <FilterTabs
          label="Show rows"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setSelected(new Set());
          }}
          tabs={[
            { value: "all", label: "All", count: workspace.counts.total },
            ...STATUS_ORDER.map((status) => ({
              value: status,
              label: STATUSES[status].label,
              count: countOf(workspace.counts, status),
            })),
          ]}
        />
        {workspace.copiedFrom && (
          <p className="text-xs text-muted-foreground">
            Carried over from your workspace on v{workspace.copiedFrom}: rows that changed since are back to To do.
          </p>
        )}
      </div>

      {/* What to do with the selected rows: stays in view while scrolling */}
      <div
        className={cn(
          "sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-sm",
          selected.size === 0 && "text-muted-foreground",
        )}
        role="toolbar"
        aria-label="Selected rows"
      >
        <span className="mr-1 text-sm tabular-nums">
          {selected.size === 0
            ? "Select rows to mark them (Shift-click for a range)"
            : `${selected.size} ${selected.size === 1 ? "row" : "rows"} selected`}
        </span>
        {selected.size > 0 && (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={update.isPending}>
                  Status
                  <ChevronDown aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {STATUS_ORDER.map((status) => (
                  <DropdownMenuItem key={status} onSelect={() => void change({ status })}>
                    <StatusBadge status={status} />
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <ColorMenu
              current={shared(
                picked.map((id) => markOf(id).color),
                null,
              )}
              disabled={update.isPending}
              onPick={(color) => void change({ color })}
            />
            <NoteDialog
              count={selected.size}
              current={shared(
                picked.map((id) => markOf(id).note ?? ""),
                "",
              )}
              disabled={update.isPending}
              onSave={(note) => change({ note })}
            />
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setSelected(new Set())}>
              <X aria-hidden />
              Clear selection
            </Button>
          </>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <caption className="sr-only">
            {version.label}: {version.rows.length} variables. Select rows to mark their status, colour or note.
          </caption>
          <thead>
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
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={version.columns.length + 2} className={cn(DOCUMENT_CELL, "text-muted-foreground")}>
                  No rows {filter === "all" ? "" : `marked ${STATUSES[filter].label}`}.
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
