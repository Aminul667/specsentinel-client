"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Columns3,
  Copy,
  ListPlus,
  LoaderCircle,
  Lock,
  LockOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  Rows3,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import {
  getSpecsGetVersionQueryKey,
  specsAddRow,
  specsDeleteRow,
  specsMoveRow,
  specsUpdateColumns,
  specsUpdateRow,
} from "@/api/generated/endpoints/specs/specs";
import type { ColumnInput, SpecColumn, SpecVersionRead } from "@/api/generated/models";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { COMMON_COLUMNS } from "../content";
import { ColumnDialog } from "./ColumnDialog";
import { ColumnHeader, RowNumberHeader, tableLayout, ZoomableTableFrame } from "./specTableLayout";

type TableStepProps = {
  version: SpecVersionRead;
  backHref: string;
  finishHref: string;
};

type Cell = { row: number; col: number };
type DialogState = { mode: "add" } | { mode: "edit"; column: SpecColumn } | null;

/**
 * Step 3: the specification table. Columns are managed from their header menus; rows (the
 * variables) are edited in place, cell by cell, like a spreadsheet. Every change is saved
 * straight away, one request at a time and in order.
 */
export function TableStep({ version, backHref, finishHref }: TableStepProps) {
  const queryClient = useQueryClient();
  const refresh = useRefreshProjectData();
  const gridId = useId();
  const specId = version.spec.id;
  const number = version.number;
  const versionKey = getSpecsGetVersionQueryKey(specId, number);
  const { columns, rows } = version;
  const { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass } = tableLayout(columns);

  // --- Saving: one request at a time, in order; the newest version replaces the cached one ---
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const [inFlight, setInFlight] = useState(0);
  const [failed, setFailed] = useState(false);
  // Cell edits shown before the server confirms them, by "rowId:columnId"
  const [pending, setPending] = useState<Record<string, string>>({});

  function enqueue(task: () => Promise<SpecVersionRead>): Promise<SpecVersionRead> {
    setInFlight((count) => count + 1);
    const run = chain.current.then(task).then((saved) => {
      queryClient.setQueryData(versionKey, saved);
      setFailed(false);
      return saved;
    });
    chain.current = run.catch(() => undefined);
    void run
      .catch(() => setFailed(true))
      .finally(() => setInFlight((count) => count - 1));
    return run;
  }

  /** The revision to send with column changes: the newest one seen, read when the request runs. */
  const latestRevision = () => queryClient.getQueryData<SpecVersionRead>(versionKey)?.revision ?? version.revision;

  /** For menu actions with no form to show errors in. */
  async function run(task: () => Promise<SpecVersionRead>, done?: string) {
    try {
      const saved = await enqueue(task);
      if (done) toast.success(done);
      void refresh(); // counts in the versions table
      return saved;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return null;
    }
  }

  // --- Columns ---
  const [dialog, setDialog] = useState<DialogState>(null);
  const [deletingColumn, setDeletingColumn] = useState<SpecColumn | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const saveColumns = (next: ColumnInput[]) =>
    enqueue(() => specsUpdateColumns(specId, number, { columns: next, revision: latestRevision() }));

  const moveColumn = (index: number, to: number) => {
    const next = [...columns];
    const [column] = next.splice(index, 1);
    if (!column) return;
    next.splice(to, 0, column);
    void run(() => specsUpdateColumns(specId, number, { columns: next, revision: latestRevision() }), `${column.name} moved`);
  };

  const addCommonColumns = () => {
    const taken = new Set(columns.map((column) => column.name.toLowerCase()));
    const added = COMMON_COLUMNS.filter((column) => !taken.has(column.name.toLowerCase()));
    void run(
      () => specsUpdateColumns(specId, number, { columns: [...columns, ...added], revision: latestRevision() }),
      `${added.length} common columns added`,
    );
  };

  // Lock (freeze) a column and every one to its left; unlock it and the locked ones to its right
  const setLock = (index: number, locked: boolean) => {
    const next = columns.map((column, i) => ((locked ? i <= index : i >= index) ? { ...column, locked } : column));
    const name = columns[index]?.name;
    const done = locked
      ? index === 0
        ? `${name} locked`
        : `${name} and the columns to its left locked`
      : index === lockedCount - 1
        ? `${name} unlocked`
        : `${name} and the columns to its right unlocked`;
    void run(() => specsUpdateColumns(specId, number, { columns: next, revision: latestRevision() }), done);
  };

  const columnMenu = (column: SpecColumn, index: number) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-mt-1 -mr-1.5 size-7 text-muted-foreground"
          aria-label={`Actions for column ${column.name}`}
          title="Column actions"
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={() => setDialog({ mode: "edit", column })}>
          <Pencil aria-hidden />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem disabled={column.locked || index <= lockedCount} onSelect={() => moveColumn(index, index - 1)}>
          <ArrowLeft aria-hidden />
          Move left
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={column.locked || index === columns.length - 1}
          onSelect={() => moveColumn(index, index + 1)}
        >
          <ArrowRight aria-hidden />
          Move right
        </DropdownMenuItem>
        {column.locked ? (
          <DropdownMenuItem onSelect={() => setLock(index, false)}>
            <LockOpen aria-hidden />
            Unlock
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => setLock(index, true)}>
            <Lock aria-hidden />
            Lock
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={column.locked} onSelect={() => setDeletingColumn(column)}>
          <Trash2 aria-hidden />
          {column.locked ? "Unlock to delete" : "Delete"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // --- Rows and cells ---
  const [active, setActive] = useState<Cell | null>(null);
  const [editing, setEditing] = useState<{ cell: Cell; draft: string } | null>(null);
  const [deletingRow, setDeletingRow] = useState<number | null>(null);

  const cellId = (cell: Cell) => `${gridId}-${cell.row}-${cell.col}`;
  const valueOf = (rowIndex: number, colIndex: number) => {
    const row = rows[rowIndex];
    const column = columns[colIndex];
    if (!row || !column) return "";
    return pending[`${row.id}:${column.id}`] ?? row.values[column.id] ?? "";
  };

  // Keep keyboard focus on the active cell while not typing in it
  useEffect(() => {
    if (active && !editing) document.getElementById(cellId(active))?.focus();
    // cellId depends only on gridId, which never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, editing]);

  const startEditing = (cell: Cell, draft?: string) => {
    setActive(cell);
    setEditing({ cell, draft: draft ?? valueOf(cell.row, cell.col) });
  };

  /** Save one cell if it changed (shown at once; reverted if the save fails). */
  const commit = (cell: Cell, draft: string) => {
    const row = rows[cell.row];
    const column = columns[cell.col];
    if (!row || !column || draft === valueOf(cell.row, cell.col)) return;
    const key = `${row.id}:${column.id}`;
    setPending((current) => ({ ...current, [key]: draft }));
    enqueue(() => specsUpdateRow(specId, number, row.id, { values: { [column.id]: draft } }))
      .catch((error: unknown) => toast.error(getApiErrorMessage(error)))
      .finally(() =>
        setPending((current) => {
          if (current[key] !== draft) return current; // a newer edit is on its way
          const next = { ...current };
          delete next[key];
          return next;
        }),
      );
  };

  /** The cell next to `cell` in reading order (Tab), or null at either end. */
  const step = (cell: Cell, forward: boolean): Cell | null => {
    const flat = cell.row * columns.length + cell.col + (forward ? 1 : -1);
    if (flat < 0 || flat >= rows.length * columns.length) return null;
    return { row: Math.floor(flat / columns.length), col: flat % columns.length };
  };
  const clampCell = (row: number, col: number): Cell => ({
    row: Math.max(0, Math.min(rows.length - 1, row)),
    col: Math.max(0, Math.min(columns.length - 1, col)),
  });

  const onCellKeyDown = (event: React.KeyboardEvent, cell: Cell) => {
    const moves: Record<string, Cell> = {
      ArrowUp: clampCell(cell.row - 1, cell.col),
      ArrowDown: clampCell(cell.row + 1, cell.col),
      ArrowLeft: clampCell(cell.row, cell.col - 1),
      ArrowRight: clampCell(cell.row, cell.col + 1),
      Home: clampCell(cell.row, 0),
      End: clampCell(cell.row, columns.length - 1),
    };
    const target = moves[event.key];
    if (target) {
      event.preventDefault();
      setActive(target);
    } else if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      startEditing(cell);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      commit(cell, "");
    } else if (event.key === "Tab") {
      const next = step(cell, !event.shiftKey);
      if (next) {
        event.preventDefault();
        setActive(next);
      }
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing starts editing, replacing the value (as in a spreadsheet)
      event.preventDefault();
      startEditing(cell, event.key);
    }
  };

  const onEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>, cell: Cell) => {
    const draft = event.currentTarget.value;
    if (event.key === "Escape") {
      event.preventDefault();
      setEditing(null);
    } else if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      // Enter saves and moves down; Shift+Enter is a new line
      event.preventDefault();
      commit(cell, draft);
      setEditing(null);
      setActive(clampCell(cell.row + 1, cell.col));
    } else if (event.key === "Tab") {
      event.preventDefault();
      commit(cell, draft);
      setEditing(null);
      setActive(step(cell, !event.shiftKey) ?? cell);
    }
  };

  const addRow = async (position?: number, copyFrom?: string) => {
    const saved = await run(() => specsAddRow(specId, number, { position, copyFrom }));
    if (!saved) return;
    const index = position ?? saved.rows.length - 1;
    if (!copyFrom) startEditing({ row: Math.min(index, saved.rows.length - 1), col: 0 }, "");
  };

  const moveRow = (index: number, to: number) => {
    const row = rows[index];
    if (!row) return;
    void run(() => specsMoveRow(specId, number, row.id, { position: to }), `Row ${index + 1} moved`);
    setActive(null);
  };

  const rowMenu = (index: number) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
          aria-label={`Actions for row ${index + 1}`}
          title="Row actions"
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuItem onSelect={() => void addRow(index)}>
          <ArrowUp aria-hidden />
          Insert row above
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void addRow(index + 1)}>
          <ArrowDown aria-hidden />
          Insert row below
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void addRow(index + 1, rows[index]?.id)}>
          <Copy aria-hidden />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={index === 0} onSelect={() => moveRow(index, index - 1)}>
          <ArrowUp aria-hidden />
          Move up
        </DropdownMenuItem>
        <DropdownMenuItem disabled={index === rows.length - 1} onSelect={() => moveRow(index, index + 1)}>
          <ArrowDown aria-hidden />
          Move down
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => setDeletingRow(index)}>
          <Trash2 aria-hidden />
          Delete row
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // --- Status ---
  const emptyMandatory = rows.reduce(
    (count, _row, r) => count + columns.filter((column, c) => column.required && !valueOf(r, c).trim()).length,
    0,
  );
  const status =
    inFlight > 0 ? (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
        Saving…
      </span>
    ) : failed ? (
      <span className="text-xs text-destructive" role="alert">
        Couldn&apos;t save the last change
      </span>
    ) : rows.length > 0 ? (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        <Check className="size-3.5" aria-hidden />
        All changes saved
      </span>
    ) : null;

  const deletingRowLabel = (index: number) => {
    const first = valueOf(index, 0).trim();
    return `row ${index + 1}${first ? ` (${first})` : ""}`;
  };
  const canFinish = columns.length > 0 && rows.length > 0;

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Specification table</CardTitle>
          <CardDescription>
            Add the columns, then a row per variable. Click a cell to type; Enter saves and moves down, Tab moves
            right, Esc cancels. Mandatory columns need a value in every row. Locking a column freezes it and every
            column to its left.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {columns.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Columns3 className="size-5" aria-hidden />
              </div>
              <div className="grid gap-1">
                <p className="font-medium">No columns yet</p>
                <p className="max-w-md text-sm text-muted-foreground text-pretty">
                  Add the columns one by one, or start with the common ones (Variable, Label, Type, Units, Source,
                  Derivation, Comments) and change them as you need.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setDialog({ mode: "add" })}>
                  <Plus aria-hidden />
                  Add column
                </Button>
                <Button variant="outline" onClick={addCommonColumns}>
                  <ListPlus aria-hidden />
                  Start with common columns
                </Button>
              </div>
            </div>
          ) : (
            <ZoomableTableFrame
              zoomable
              toolbarStart={
                <>
                  <Button onClick={() => setDialog({ mode: "add" })}>
                    <Plus aria-hidden />
                    Add column
                  </Button>
                  <Button variant="outline" onClick={() => void addRow()}>
                    <Rows3 aria-hidden />
                    Add row
                  </Button>
                </>
              }
              toolbarStatus={
                <>
                  {emptyMandatory > 0 && (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <TriangleAlert className="size-3.5" aria-hidden />
                      {emptyMandatory} mandatory {emptyMandatory === 1 ? "cell" : "cells"} empty
                    </span>
                  )}
                  {status}
                </>
              }
            >
              {(tableProps) => (
                <table
                  {...tableProps}
                  role="grid"
                  aria-label="Specification table"
                  aria-rowcount={rows.length + 1}
                  className="w-full min-w-max border-collapse text-sm"
                >
                  <thead>
                    <tr className="border-b">
                      <RowNumberHeader style={rowNumberStyle} className={rowNumberClass} />
                      {columns.map((column, index) => (
                        <th
                          key={column.id}
                          scope="col"
                          style={cellStyle(index)}
                          className={cn(
                            "relative bg-muted px-3 py-2.5 text-left align-top",
                            cellClass(index),
                            column.id === highlightId &&
                              "animate-in bg-accent duration-300 fade-in slide-in-from-left-2 motion-reduce:animate-none",
                          )}
                        >
                          <ColumnHeader column={column}>{columnMenu(column, index)}</ColumnHeader>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td style={rowNumberStyle} className={cn("z-10 bg-card", rowNumberClass)} />
                        <td colSpan={columns.length} className="px-3 py-6 text-muted-foreground">
                          No rows yet. Use <span className="font-medium text-foreground">Add row</span> to add the
                          first variable.
                        </td>
                      </tr>
                    ) : (
                      rows.map((row, r) => (
                        <tr key={row.id} className="group/row border-b last:border-b-0">
                          <td
                            style={rowNumberStyle}
                            className={cn("z-10 bg-card px-1.5 py-1.5 align-top", rowNumberClass)}
                          >
                            <div className="flex items-center justify-between gap-0.5">
                              <span className="pl-1 text-muted-foreground tabular-nums">{r + 1}</span>
                              {rowMenu(r)}
                            </div>
                          </td>
                          {columns.map((column, c) => {
                            const cell = { row: r, col: c };
                            const value = valueOf(r, c);
                            const isActive = active?.row === r && active.col === c;
                            const isEditing = editing?.cell.row === r && editing.cell.col === c;
                            return (
                              <td
                                key={column.id}
                                id={cellId(cell)}
                                role="gridcell"
                                tabIndex={isActive || (!active && r === 0 && c === 0) ? 0 : -1}
                                aria-label={`${column.name}, row ${r + 1}${value ? "" : ", empty"}`}
                                style={cellStyle(c)}
                                onClick={() => !isEditing && startEditing(cell)}
                                onFocus={() => !isActive && setActive(cell)}
                                onKeyDown={(event) => !isEditing && onCellKeyDown(event, cell)}
                                className={cn(
                                  "h-10 cursor-text bg-card px-3 py-2 align-top outline-none",
                                  c >= lockedCount && "relative",
                                  cellClass(c),
                                  isActive && !isEditing && "ring-2 ring-primary ring-inset",
                                )}
                              >
                                {column.required && !value.trim() && (
                                  <span aria-hidden className="pointer-events-none absolute inset-0 bg-warning/10" />
                                )}
                                <span
                                  className="relative block truncate"
                                  title={value.includes("\n") || value.length > 40 ? value : undefined}
                                >
                                  {value.split("\n")[0]}
                                </span>
                                {isEditing && (
                                  <textarea
                                    autoFocus
                                    defaultValue={editing.draft}
                                    aria-label={`${column.name}, row ${r + 1}`}
                                    onFocus={(event) => {
                                      const end = event.currentTarget.value.length;
                                      event.currentTarget.setSelectionRange(end, end);
                                    }}
                                    onKeyDown={(event) => onEditorKeyDown(event, cell)}
                                    onBlur={(event) => {
                                      commit(cell, event.currentTarget.value);
                                      setEditing((current) =>
                                        current?.cell.row === r && current.cell.col === c ? null : current,
                                      );
                                    }}
                                    className="absolute top-0 left-0 z-30 field-sizing-content max-h-60 min-h-full w-[max(100%,18rem)] resize-none rounded-md border-2 border-primary bg-background px-3 py-2 text-sm shadow-lg outline-none"
                                  />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </ZoomableTableFrame>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap-reverse items-center justify-between gap-2">
        <Button variant="ghost" asChild>
          <Link href={backHref}>
            <ArrowLeft aria-hidden />
            Back
          </Link>
        </Button>
        {canFinish ? (
          <Button asChild>
            <Link href={finishHref}>Finish</Link>
          </Button>
        ) : (
          <Button disabled title={columns.length ? "Add at least one row first" : "Add at least one column first"}>
            Finish
          </Button>
        )}
      </div>

      {dialog && (
        <ColumnDialog
          key={dialog.mode === "edit" ? dialog.column.id : "add"}
          column={dialog.mode === "edit" ? dialog.column : null}
          otherNames={columns
            .filter((column) => dialog.mode !== "edit" || column.id !== dialog.column.id)
            .map((column) => column.name)}
          onClose={() => setDialog(null)}
          onSubmit={async (values) => {
            const required = values.required === "mandatory";
            if (dialog.mode === "edit") {
              await saveColumns(
                columns.map((column) =>
                  column.id === dialog.column.id ? { ...column, name: values.name, required } : column,
                ),
              );
              toast.success("Column saved");
            } else {
              const saved = await saveColumns([...columns, { name: values.name, required }]);
              setHighlightId(saved.columns.find((column) => column.name === values.name.trim())?.id ?? null);
            }
            void refresh();
            setDialog(null);
          }}
        />
      )}
      {deletingColumn && (
        <ConfirmDeleteDialog
          thing={`column ${deletingColumn.name}`}
          consequence="It's removed from the specification table, with everything filled in under it."
          open
          onOpenChange={(open) => !open && setDeletingColumn(null)}
          onConfirm={async () => {
            const next = columns.filter((column) => column.id !== deletingColumn.id);
            await run(
              () => specsUpdateColumns(specId, number, { columns: next, revision: latestRevision() }),
              `Column ${deletingColumn.name} deleted`,
            );
          }}
        />
      )}
      {deletingRow !== null && rows[deletingRow] && (
        <ConfirmDeleteDialog
          thing={deletingRowLabel(deletingRow)}
          consequence="Its values in every column are deleted too."
          open
          onOpenChange={(open) => !open && setDeletingRow(null)}
          onConfirm={async () => {
            const row = rows[deletingRow];
            if (!row) return;
            setActive(null);
            await run(() => specsDeleteRow(specId, number, row.id), `Row ${deletingRow + 1} deleted`);
          }}
        />
      )}
    </div>
  );
}
