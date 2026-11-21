"use client";

import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Columns3,
  Copy,
  GripVertical,
  ListChecks,
  LoaderCircle,
  Lock,
  LockOpen,
  MoreHorizontal,
  Pencil,
  Rows3,
  Trash2,
  X,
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
  specsUpdateTexts,
} from "@/api/generated/endpoints/specs/specs";
import type { ColumnInput, SpecColumn, SpecVersionRead } from "@/api/generated/models";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { DeleteIconButton } from "@/components/shared/DeleteIconButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { COLUMN_TYPES, type FieldTypeInfo } from "../columnTypes";
import { ROW_NUMBER_COLUMN } from "../content";
import { CellValue, ColumnHeader, RowNumberHeader, tableLayout, ZoomableTableFrame } from "./specTableLayout";
import { ColumnResizeHandle } from "./ColumnResizeHandle";
import { RichTextDialog } from "./RichTextDialog";
import { RichTextEditor } from "./RichTextEditor";
import { StatusValuesDialog } from "./StatusValuesDialog";
import { TextBlock } from "./TextBlock";
import { DragHandle, type DragItem, dropSide, DropTh, DropTr } from "./tableDnd";

type TableStepProps = {
  version: SpecVersionRead;
  backHref: string;
  finishHref: string;
};

type Cell = { row: number; col: number };

/** "Column 1", "Column 2"…: the first such name not in use. */
function nextColumnName(columns: SpecColumn[]) {
  const taken = new Set(columns.map((column) => column.name.toLowerCase()));
  let n = columns.length + 1;
  while (taken.has(`column ${n}`)) n += 1;
  return `Column ${n}`;
}

/**
 * Step 3: the specification table. "Add column" and "Add row" build it; column names are
 * edited in their header, cells in place, like a spreadsheet. Every change is saved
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
  // A column width being dragged: shown at once, saved when the drag ends
  const [dragWidth, setDragWidth] = useState<{ id: string; width: number } | null>(null);
  const { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass } = tableLayout(
    dragWidth
      ? columns.map((column) => (column.id === dragWidth.id ? { ...column, width: dragWidth.width } : column))
      : columns,
  );

  // --- Saving: one request at a time, in order; the newest version replaces the cached one ---
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const [inFlight, setInFlight] = useState(0);
  const [failed, setFailed] = useState(false);
  // Cell edits shown before the server confirms them, by "rowId:columnId"
  const [pending, setPending] = useState<Record<string, string>>({});

  function enqueue(task: () => Promise<SpecVersionRead>): Promise<SpecVersionRead> {
    setInFlight((count) => count + 1);
    const result = chain.current.then(task).then((saved) => {
      queryClient.setQueryData(versionKey, saved);
      setFailed(false);
      return saved;
    });
    chain.current = result.catch(() => undefined);
    void result.catch(() => setFailed(true)).finally(() => setInFlight((count) => count - 1));
    return result;
  }

  /** Save, then refresh lists (counts); errors become a toast. Returns null on failure. */
  async function run(task: () => Promise<SpecVersionRead>, done?: string) {
    try {
      const saved = await enqueue(task);
      if (done) toast.success(done);
      void refresh();
      return saved;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return null;
    }
  }

  // --- Columns ---
  // The revision to send with column changes: the newest one seen, read when the request runs
  const latestRevision = () => queryClient.getQueryData<SpecVersionRead>(versionKey)?.revision ?? version.revision;
  /** Save a column's width (null: automatic), keeping the dragged width on screen until it's saved. */
  const setColumnWidth = async (column: SpecColumn, width: number | null) => {
    if (width !== null) setDragWidth({ id: column.id, width });
    await saveColumns(columns.map((other) => (other.id === column.id ? { ...other, width } : other)));
    setDragWidth(null);
  };

  const saveColumns = (next: ColumnInput[], done?: string) =>
    run(() => specsUpdateColumns(specId, number, { columns: next, revision: latestRevision() }), done);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [deletingColumn, setDeletingColumn] = useState<SpecColumn | null>(null);
  // The column whose status values are being set (turning it into a status column, or editing them)
  const [statusColumn, setStatusColumn] = useState<SpecColumn | null>(null);

  // Changing the type keeps the content (the server converts it: plain text <-> rich text);
  // status cells whose value isn't in the list are marked, never removed
  const changeType = (column: SpecColumn, type: "text" | "rich_text") => {
    if (column.type === type) return;
    void saveColumns(
      columns.map((other) => (other.id === column.id ? { ...other, type, options: [] } : other)),
      `${column.name} is now a ${COLUMN_TYPES[type].label.toLowerCase()} column`,
    );
  };
  const saveStatusValues = async (column: SpecColumn, options: string[]) => {
    const saved = await saveColumns(
      columns.map((other) => (other.id === column.id ? { ...other, type: "status", options } : other)),
      column.type === "status" ? "Status values saved" : `${column.name} is now a status column`,
    );
    if (!saved) throw new Error("The column couldn't be saved. Try again.");
  };

  const addColumn = async () => {
    const saved = await saveColumns([...columns, { name: nextColumnName(columns) }]);
    const added = saved?.columns.at(-1);
    if (!added) return;
    setHighlightId(added.id);
    setRenamingId(added.id); // ready to type its real name
  };

  /** Rename a column; returns an error to show instead, if the name can't be used. */
  const renameColumn = async (column: SpecColumn, name: string): Promise<string | null> => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === column.name) return null;
    if (trimmed === ROW_NUMBER_COLUMN) return `"${ROW_NUMBER_COLUMN}" is the row-number column.`;
    const clash = columns.some((other) => other.id !== column.id && other.name.toLowerCase() === trimmed.toLowerCase());
    if (clash) return "There's already a column with this name.";
    await saveColumns(columns.map((other) => (other.id === column.id ? { ...other, name: trimmed } : other)));
    return null;
  };

  const moveColumn = (index: number, to: number) => {
    const next = [...columns];
    const [column] = next.splice(index, 1);
    if (!column) return;
    next.splice(to, 0, column);
    void saveColumns(next, `${column.name} moved`);
  };

  // Lock (freeze) a column and every one to its left; unlock it and the locked ones to its right
  const setLock = (index: number, locked: boolean) => {
    const name = columns[index]?.name;
    const done = locked
      ? index === 0
        ? `${name} locked`
        : `${name} and the columns to its left locked`
      : index === lockedCount - 1
        ? `${name} unlocked`
        : `${name} and the columns to its right unlocked`;
    void saveColumns(
      columns.map((column, i) => ((locked ? i <= index : i >= index) ? { ...column, locked } : column)),
      done,
    );
  };

  const columnMenu = (column: SpecColumn, index: number) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-mr-1.5 size-7 shrink-0 text-muted-foreground"
          aria-label={`Actions for column ${column.name}`}
          title="Column actions"
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <MenuSectionLabel>Field type</MenuSectionLabel>
          {(Object.keys(COLUMN_TYPES) as (keyof typeof COLUMN_TYPES)[]).map((type) => (
            <DropdownMenuItem
              key={type}
              className="items-start gap-3 py-2"
              onSelect={() => (type === "status" ? setStatusColumn(column) : changeType(column, type))}
            >
              <FieldTypeOption info={COLUMN_TYPES[type]} />
              {column.type === type && (
                <Check className="mt-0.5 ml-auto size-4 text-primary" aria-label="Current type" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <MenuSectionLabel>Column</MenuSectionLabel>
        <DropdownMenuItem onSelect={() => setRenamingId(column.id)}>
          <Pencil aria-hidden />
          Rename
        </DropdownMenuItem>
        {column.type === "status" && (
          <DropdownMenuItem onSelect={() => setStatusColumn(column)}>
            <ListChecks aria-hidden />
            Edit status values
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={column.locked || index <= lockedCount}
          onSelect={() => moveColumn(index, index - 1)}
        >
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
  // A rich-text cell open in the large editor, with what was typed so far
  const [expanded, setExpanded] = useState<{ cell: Cell; draft: string } | null>(null);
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
    if (active && !editing) document.getElementById(`${gridId}-${active.row}-${active.col}`)?.focus();
  }, [active, editing, gridId]);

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
      // Typing starts editing, replacing the value (as in a spreadsheet); a rich-text cell
      // opens on its content instead, so formatting is never lost by a stray key
      event.preventDefault();
      startEditing(cell, columns[cell.col]?.type === "rich_text" ? undefined : event.key);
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
    if (!saved || copyFrom) return;
    startEditing({ row: Math.min(position ?? saved.rows.length - 1, saved.rows.length - 1), col: 0 }, "");
  };

  const moveRow = (index: number, to: number) => {
    const row = rows[index];
    if (!row) return;
    setActive(null);
    void run(() => specsMoveRow(specId, number, row.id, { position: to }), `Row ${index + 1} moved`);
  };

  // --- Drag and drop: columns by their header handle, rows by the handle in "#" ---
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<DragItem | null>(null);

  /** Where `dragging` would land on `target`: "before"/"after", or null if it can't go there. */
  const landing = (target: DragItem | null) => {
    if (!dragging || !target || target.kind !== dragging.kind) return null;
    // Columns can't be dropped among the locked (frozen) ones
    if (dragging.kind === "column" && target.index < lockedCount) return null;
    return dropSide(dragging.index, target.index);
  };
  const side = landing(dropTarget);
  const columnDropLine = (index: number) =>
    dropTarget?.kind === "column" && dropTarget.index === index && side
      ? side === "before"
        ? "shadow-[inset_3px_0_0_var(--color-primary)]"
        : "shadow-[inset_-3px_0_0_var(--color-primary)]"
      : undefined;
  const rowDropLine = (index: number) =>
    dropTarget?.kind === "row" && dropTarget.index === index && side
      ? side === "before"
        ? "shadow-[inset_0_3px_0_var(--color-primary)]"
        : "shadow-[inset_0_-3px_0_var(--color-primary)]"
      : undefined;

  const endDrag = () => {
    if (dragging && dropTarget && landing(dropTarget)) {
      if (dragging.kind === "column") moveColumn(dragging.index, dropTarget.index);
      else moveRow(dragging.index, dropTarget.index);
    }
    setDragging(null);
    setDropTarget(null);
  };

  // The row menu opens from a click on the row's drag handle (a drag doesn't open it)
  const [rowMenuIndex, setRowMenuIndex] = useState<number | null>(null);

  const rowMenu = (index: number) => (
    <DropdownMenu
      modal={false}
      open={rowMenuIndex === index}
      onOpenChange={(open) => setRowMenuIndex(open ? index : null)}
    >
      {/* Only positions the menu (the handle opens it); ignores the mouse so it never covers the handle */}
      <DropdownMenuTrigger asChild>
        <span className="pointer-events-none absolute top-0 left-0 size-6" aria-hidden tabIndex={-1} />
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
    ) : columns.length > 0 ? (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        <Check className="size-3.5" aria-hidden />
        All changes saved
      </span>
    ) : null;

  const buttons = (
    <>
      <Button onClick={() => void addColumn()}>
        <Columns3 aria-hidden />
        Add column
      </Button>
      <Button
        variant="outline"
        onClick={() => void addRow()}
        disabled={columns.length === 0}
        title={columns.length === 0 ? "Add a column first" : undefined}
      >
        <Rows3 aria-hidden />
        Add row
      </Button>
    </>
  );

  /** Save the text before or after the table (like cells: in order, no revision check). */
  const saveText = (texts: { textBefore?: string; textAfter?: string }) =>
    enqueue(() => specsUpdateTexts(specId, number, texts)).catch((error: unknown) =>
      toast.error(getApiErrorMessage(error)),
    );

  const rowLabel = (index: number) => {
    const first = valueOf(index, 0).trim();
    return `row ${index + 1}${first ? ` (${first})` : ""}`;
  };
  const canFinish = columns.length > 0 && rows.length > 0;

  return (
    <div className="grid gap-6">
      <TextBlock
        name="text before the table"
        value={version.textBefore}
        onSave={(value) => saveText({ textBefore: value })}
      />
      <Card>
        <CardHeader>
          <CardTitle>Specification table</CardTitle>
          <CardDescription>
            Add columns and rows, then click a cell to type. Enter saves and moves down, Tab moves right, Esc cancels.
            Locking a column freezes it and every column to its left.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {columns.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">{buttons}</div>
          ) : (
            <DndContext
              sensors={sensors}
              onDragStart={({ active: item }) => setDragging(item.data.current as DragItem)}
              onDragOver={({ over: target }) => setDropTarget((target?.data.current as DragItem | undefined) ?? null)}
              onDragEnd={endDrag}
              onDragCancel={() => {
                setDragging(null);
                setDropTarget(null);
              }}
            >
              <ZoomableTableFrame toolbarStart={buttons} toolbarStatus={status}>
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
                          <DropTh
                            key={column.id}
                            dropId={`column:${column.id}`}
                            item={{ kind: "column", index }}
                            scope="col"
                            style={cellStyle(index)}
                            className={cn(
                              "group/col relative bg-muted px-3 py-2 text-left align-middle",
                              cellClass(index),
                              columnDropLine(index),
                              dragging?.kind === "column" && dragging.index === index && "opacity-40",
                              column.id === highlightId &&
                                "animate-in bg-accent duration-300 fade-in slide-in-from-left-2 motion-reduce:animate-none",
                            )}
                          >
                            {/* Drag and delete float above the column's top edge, shown on hover */}
                            <div className="absolute -top-3.5 right-11 z-30 hidden items-center gap-0.5 rounded-md border bg-popover/70 p-0.5 opacity-60 shadow-xs transition-opacity group-focus-within/col:flex group-hover/col:flex focus-within:opacity-100 hover:opacity-100">
                              {!column.locked && (
                                <DragHandle
                                  id={`column:${column.id}`}
                                  item={{ kind: "column", index }}
                                  label={`Drag column ${column.name} to reorder`}
                                />
                              )}
                              <DeleteIconButton
                                label={`Delete column ${column.name}`}
                                title={column.locked ? "Unlock to delete" : "Delete column"}
                                disabled={column.locked}
                                onClick={() => setDeletingColumn(column)}
                              />
                            </div>
                            <ColumnHeader
                              column={column}
                              title={
                                <ColumnName
                                  column={column}
                                  editing={renamingId === column.id}
                                  onEdit={() => setRenamingId(column.id)}
                                  onDone={() => setRenamingId(null)}
                                  onRename={(name) => renameColumn(column, name)}
                                />
                              }
                            >
                              {columnMenu(column, index)}
                            </ColumnHeader>
                            <ColumnResizeHandle
                              label={`Resize column ${column.name}`}
                              onResize={(width) => setDragWidth({ id: column.id, width })}
                              onCommit={(width) => void setColumnWidth(column, width)}
                              onReset={() => void setColumnWidth(column, null)}
                            />
                          </DropTh>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr>
                          <td style={rowNumberStyle} className={cn("z-10 bg-card", rowNumberClass)} />
                          <td colSpan={columns.length} className="px-3 py-6 text-muted-foreground">
                            No rows yet. Use <span className="font-medium text-foreground">Add row</span> to add the
                            first one.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, r) => (
                          <DropTr
                            key={row.id}
                            dropId={`row:${row.id}`}
                            item={{ kind: "row", index: r }}
                            className={cn(
                              "group/row border-b last:border-b-0",
                              dragging?.kind === "row" && dragging.index === r && "opacity-40",
                            )}
                          >
                            <td
                              style={rowNumberStyle}
                              className={cn("z-10 bg-card px-0.5 py-1.5 align-top", rowNumberClass, rowDropLine(r))}
                            >
                              {/* The number; on hover (or while its menu is open) the row's actions take its place */}
                              <div className="relative flex h-6 items-center justify-center">
                                <span
                                  className={cn(
                                    "text-muted-foreground tabular-nums group-focus-within/row:hidden group-hover/row:hidden",
                                    rowMenuIndex === r && "hidden",
                                  )}
                                >
                                  {r + 1}
                                </span>
                                <div
                                  className={cn(
                                    "hidden items-center opacity-60 transition-opacity group-focus-within/row:flex group-hover/row:flex focus-within:opacity-100 hover:opacity-100",
                                    rowMenuIndex === r && "flex opacity-100",
                                  )}
                                >
                                  <DragHandle
                                    id={`row:${row.id}`}
                                    item={{ kind: "row", index: r }}
                                    label={`Row ${r + 1}: drag to reorder, or press Enter for its options`}
                                    title="Drag to move · click for options"
                                    onClick={() => setRowMenuIndex(r)}
                                  />
                                  <DeleteIconButton label={`Delete row ${r + 1}`} onClick={() => setDeletingRow(r)} />
                                </div>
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
                                    "h-10 bg-card px-3 py-2 align-top outline-none",
                                    column.type === "status" ? "cursor-default" : "cursor-text",
                                    c >= lockedCount && "relative",
                                    cellClass(c),
                                    columnDropLine(c),
                                    rowDropLine(r),
                                    dragging?.kind === "column" && dragging.index === c && "opacity-40",
                                    isActive && !isEditing && "ring-2 ring-primary ring-inset",
                                  )}
                                >
                                  <CellValue column={column} value={value} />
                                  {isEditing && column.type === "status" && (
                                    // A status cell picks one of its column's values
                                    <DropdownMenu open onOpenChange={(open) => !open && setEditing(null)}>
                                      <DropdownMenuTrigger asChild>
                                        <span className="absolute inset-0" aria-hidden />
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="start" className="min-w-48">
                                        {column.options.map((option) => (
                                          <DropdownMenuItem key={option} onSelect={() => commit(cell, option)}>
                                            {option}
                                            {value === option && (
                                              <Check className="ml-auto text-primary" aria-label="Current value" />
                                            )}
                                          </DropdownMenuItem>
                                        ))}
                                        {value && (
                                          <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem onSelect={() => commit(cell, "")}>
                                              <X aria-hidden />
                                              Clear
                                            </DropdownMenuItem>
                                          </>
                                        )}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                  {isEditing && column.type === "rich_text" && (
                                    <RichTextEditor
                                      value={editing.draft}
                                      label={`${column.name}, row ${r + 1}`}
                                      onSave={(next) => {
                                        commit(cell, next);
                                        setEditing(null);
                                      }}
                                      onCancel={() => setEditing(null)}
                                      onTab={(next, backwards) => {
                                        commit(cell, next);
                                        setEditing(null);
                                        setActive(step(cell, !backwards) ?? cell);
                                      }}
                                      onExpand={(next) => {
                                        setEditing(null);
                                        setExpanded({ cell, draft: next });
                                      }}
                                    />
                                  )}
                                  {isEditing && column.type === "text" && (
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
                          </DropTr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </ZoomableTableFrame>
              {/* What follows the pointer while dragging (outside the zoomed table, so it isn't scaled) */}
              <DragOverlay dropAnimation={null}>
                {dragging && (
                  <div className="flex w-fit items-center gap-2 rounded-md border bg-popover px-3 py-1.5 text-sm font-medium shadow-lg">
                    <GripVertical className="size-4 text-muted-foreground" aria-hidden />
                    {dragging.kind === "column"
                      ? columns[dragging.index]?.name
                      : `Row ${dragging.index + 1}${valueOf(dragging.index, 0) ? ` · ${valueOf(dragging.index, 0).split("\n")[0]}` : ""}`}
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          )}
        </CardContent>
      </Card>
      <TextBlock
        name="text after the table"
        value={version.textAfter}
        onSave={(value) => saveText({ textAfter: value })}
      />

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

      {expanded && columns[expanded.cell.col] && (
        <RichTextDialog
          title={`${columns[expanded.cell.col]?.name} · ${rowLabel(expanded.cell.row)}`}
          savedValue={valueOf(expanded.cell.row, expanded.cell.col)}
          draft={expanded.draft}
          onSave={(next) => {
            commit(expanded.cell, next);
            setActive(expanded.cell);
            setExpanded(null);
          }}
          onClose={() => {
            setActive(expanded.cell);
            setExpanded(null);
          }}
        />
      )}
      {statusColumn && (
        <StatusValuesDialog
          column={statusColumn}
          onClose={() => setStatusColumn(null)}
          onSave={(options) => saveStatusValues(statusColumn, options)}
        />
      )}
      {deletingColumn && (
        <ConfirmDeleteDialog
          thing={`column ${deletingColumn.name}`}
          consequence="It's removed from the specification table, with everything filled in under it."
          open
          onOpenChange={(open) => !open && setDeletingColumn(null)}
          onConfirm={() =>
            saveColumns(
              columns.filter((column) => column.id !== deletingColumn.id),
              `Column ${deletingColumn.name} deleted`,
            )
          }
        />
      )}
      {deletingRow !== null && rows[deletingRow] && (
        <ConfirmDeleteDialog
          thing={rowLabel(deletingRow)}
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

type ColumnNameProps = {
  column: SpecColumn;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  /** Saves the name; resolves to an error message to show, or null when done. */
  onRename: (name: string) => Promise<string | null>;
};

/** A column's name in its header: click to rename in place (Enter saves, Esc cancels). */
function ColumnName({ column, editing, onEdit, onDone, onRename }: ColumnNameProps) {
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        title="Rename"
        className="block w-full truncate rounded-sm text-left font-medium outline-none hover:underline hover:decoration-dotted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {column.name}
      </button>
    );
  }

  const save = async (value: string) => {
    const problem = await onRename(value);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    onDone();
  };

  return (
    <div className="grid gap-1">
      <input
        autoFocus
        defaultValue={column.name}
        maxLength={60}
        aria-label="Column name"
        aria-invalid={error ? true : undefined}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void save(event.currentTarget.value);
          } else if (event.key === "Escape") {
            event.preventDefault();
            setError(null);
            onDone();
          }
        }}
        onBlur={(event) => void save(event.currentTarget.value)}
        className="h-7 w-full rounded-md border border-input bg-background px-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
      />
      {error && (
        <span role="alert" className="text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

/** A section title inside a menu, e.g. "FIELD TYPE". */
function MenuSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <DropdownMenuLabel className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
      {children}
    </DropdownMenuLabel>
  );
}

/** A field type in the menu: its icon, name and one-line description. */
function FieldTypeOption({ info }: { info: FieldTypeInfo }) {
  const Icon = info.icon;
  return (
    <>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="grid gap-0.5">
        <span className="font-medium">{info.label}</span>
        <span className="text-xs text-muted-foreground">{info.description}</span>
      </span>
    </>
  );
}
