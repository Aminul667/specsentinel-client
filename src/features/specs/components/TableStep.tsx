"use client";

import { DndContext, DragOverlay } from "@dnd-kit/core";
import { ArrowLeft, Columns3, GripVertical, Rows3 } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import {
  getSpecsGetVersionQueryKey,
  specsAddRow,
  specsDeleteRow,
  specsMoveRow,
  specsUpdateColumns,
  specsUpdateRow,
  specsUpdateRows,
  specsUpdateTexts,
} from "@/api/generated/endpoints/specs/specs";
import type { ColumnInput, SpecColumn, SpecVersionRead } from "@/api/generated/models";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { DeleteIconButton } from "@/components/shared/DeleteIconButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CommentMarker } from "@/features/comments/components/CommentMarker";
import { CommentsButton } from "@/features/comments/components/CommentsButton";
import { targetKey, targetLabel } from "@/features/comments/threads";
import { useVersionComments } from "@/features/comments/useVersionComments";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { COLUMN_TYPES } from "../columnTypes";
import { nextColumnName, ROW_NUMBER_COLUMN } from "../content";
import { SaveStatus, useSaveQueue } from "../hooks/useSaveQueue";
import { useTableDnd } from "../hooks/useTableDnd";
import { listChoices } from "../lists";
import { parseClipboardTable, planPaste } from "../paste";
import { ColumnMenu } from "./ColumnMenu";
import { ColumnName } from "./ColumnName";
import { ColumnResizeHandle } from "./ColumnResizeHandle";
import { type CellMove, EditableCell } from "./EditableCell";
import { ListColumnDialog, type ListSettings } from "./ListColumnDialog";
import { RichTextDialog } from "./RichTextDialog";
import { RowMenu } from "./RowMenu";
import { ColumnHeader, RowNumberHeader, tableLayout, ZoomableTableFrame } from "./specTableLayout";
import { DragHandle, DropTh, DropTr } from "./tableDnd";
import { TextBlock } from "./TextBlock";

type TableStepProps = {
  version: SpecVersionRead;
  backHref: string;
  finishHref: string;
};

type Cell = { row: number; col: number };

/**
 * Step 3: the specification table. "Add column" and "Add row" build it; column names are
 * edited in their header, cells in place like a spreadsheet, and a block copied from Excel
 * can be pasted in. Every change is saved straight away, in order (useSaveQueue).
 */
export function TableStep({ version, backHref, finishHref }: TableStepProps) {
  const gridId = useId();
  const specId = version.spec.id;
  const number = version.number;
  const { columns, rows } = version;
  const comments = useVersionComments(version);
  // What each list column's cells pick from (its own values, the sources or another column's)
  const choices = Object.fromEntries(columns.map((column) => [column.id, listChoices(column, version)]));

  // --- Editing state (also pauses the live refresh while something is being typed) ---
  const [active, setActive] = useState<Cell | null>(null);
  const [editing, setEditing] = useState<{ cell: Cell; draft: string } | null>(null);
  // A rich-text cell open in the large editor, with what was typed so far
  const [expanded, setExpanded] = useState<{ cell: Cell; draft: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [listColumn, setListColumn] = useState<SpecColumn | null>(null);
  const [deletingColumn, setDeletingColumn] = useState<SpecColumn | null>(null);
  const [deletingRow, setDeletingRow] = useState<number | null>(null);
  const [rowMenuIndex, setRowMenuIndex] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // A column width being dragged: shown at once, saved when the drag ends
  const [dragWidth, setDragWidth] = useState<{ id: string; width: number } | null>(null);

  const busy = Boolean(
    editing || expanded || renamingId || listColumn || deletingColumn || deletingRow !== null || dragWidth,
  );
  const { enqueue, run, latest, inFlight, failed } = useSaveQueue(getSpecsGetVersionQueryKey(specId, number), busy);

  const { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass } = tableLayout(
    dragWidth
      ? columns.map((column) => (column.id === dragWidth.id ? { ...column, width: dragWidth.width } : column))
      : columns,
  );

  // --- Columns: every change sends the whole list, with the columns' revision it started from ---
  const saveColumns = (next: ColumnInput[], done?: string) =>
    run(
      () =>
        specsUpdateColumns(specId, number, {
          columns: next,
          columnsRevision: latest()?.columnsRevision ?? version.columnsRevision,
        }),
      done,
    );
  const updateColumn = (column: SpecColumn, change: Partial<ColumnInput>, done?: string) =>
    saveColumns(
      columns.map((other) => (other.id === column.id ? { ...other, ...change } : other)),
      done,
    );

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
    await updateColumn(column, { name: trimmed });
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

  /** Save a column's width (null: automatic), keeping the dragged width on screen until it's saved. */
  const setColumnWidth = async (column: SpecColumn, width: number | null) => {
    if (width !== null) setDragWidth({ id: column.id, width });
    await updateColumn(column, { width });
    setDragWidth(null);
  };

  // Changing the type keeps the content (the server converts plain text <-> rich text)
  const changeType = (column: SpecColumn, type: "text" | "rich_text") => {
    if (column.type === type) return;
    void updateColumn(
      column,
      { type, options: [], valuesFrom: "own", valuesColumn: null },
      `${column.name} is now a ${COLUMN_TYPES[type].label.toLowerCase()} column`,
    );
  };
  const saveList = async (column: SpecColumn, settings: ListSettings) => {
    const done = column.type === "list" ? "List saved" : `${column.name} is now a list column`;
    if (!(await updateColumn(column, { type: "list", ...settings }, done))) {
      throw new Error("The column couldn't be saved. Try again.");
    }
  };

  // --- Cells ---
  // Cell edits shown before the server confirms them, by "rowId:columnId"
  const [pending, setPending] = useState<Record<string, string>>({});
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

  /** A cell's editor finished: save, stop editing it, and move where its key said. */
  const finishEditing = (cell: Cell, value: string, move: CellMove) => {
    commit(cell, value);
    setEditing((current) => (current?.cell.row === cell.row && current.cell.col === cell.col ? null : current));
    if (move === "down") setActive(clampCell(cell.row + 1, cell.col));
    else if (move) tabFrom(cell, move === "forward");
  };

  /** Tab: the next cell in reading order; from the very last cell, a new row (its first cell). */
  const tabFrom = (cell: Cell, forward: boolean) => {
    const next = step(cell, forward);
    if (next) setActive(next);
    else if (forward) void addRow();
    else setActive(cell);
  };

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
      // Shift+Tab from the first cell leaves the table as usual
      if (step(cell, !event.shiftKey) || !event.shiftKey) {
        event.preventDefault();
        tabFrom(cell, !event.shiftKey);
      }
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing starts editing, replacing the value (as in a spreadsheet); a rich-text cell
      // opens on its content instead, so formatting is never lost by a stray key
      event.preventDefault();
      startEditing(cell, columns[cell.col]?.type === "rich_text" ? undefined : event.key);
    }
  };

  /** Paste a block copied from Excel (or a single value) starting at `cell`, in one save. */
  const paste = (event: React.ClipboardEvent, cell: Cell) => {
    const table = parseClipboardTable(event.clipboardData.getData("text/plain"));
    if (table.length === 0) return;
    event.preventDefault();
    const { request, cellCount, skippedColumns } = planPaste(table, columns, rows, cell);
    const added = request.newRows?.length ?? 0;
    const done = [
      `${cellCount} ${cellCount === 1 ? "cell" : "cells"} pasted`,
      added ? `${added} ${added === 1 ? "row" : "rows"} added` : null,
      skippedColumns ? `${skippedColumns} ${skippedColumns === 1 ? "column didn't" : "columns didn't"} fit` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    void run(() => specsUpdateRows(specId, number, request), done);
  };

  // --- Rows ---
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

  // --- Deleting, with an Undo in the confirmation toast ---
  const undoable = (message: string, undo: () => Promise<unknown>) =>
    toast.success(message, { action: { label: "Undo", onClick: () => void undo() } });

  const deleteRow = async (index: number) => {
    const row = rows[index];
    if (!row) return;
    setActive(null);
    if (!(await run(() => specsDeleteRow(specId, number, row.id)))) return;
    // Put back: the same values, at the same place
    undoable(`Row ${index + 1} deleted`, () =>
      run(() => specsAddRow(specId, number, { position: index, values: row.values }), `Row ${index + 1} put back`),
    );
  };

  const deleteColumn = async (column: SpecColumn) => {
    const index = columns.findIndex((other) => other.id === column.id);
    const filled = rows.flatMap((row) => {
      const value = row.values[column.id];
      return value ? [{ rowId: row.id, values: { [column.id]: value } }] : [];
    });
    if (!(await saveColumns(columns.filter((other) => other.id !== column.id)))) return;
    // Put back: the column (same id, type and width) where it was, then its values
    undoable(`Column ${column.name} deleted`, async () => {
      const current = latest();
      if (!current) return;
      const next = [...current.columns];
      const lockedNow = next.findIndex((other) => !other.locked);
      next.splice(Math.max(index, lockedNow === -1 ? next.length : lockedNow), 0, { ...column, locked: false });
      const restored = await saveColumns(next);
      if (!restored) return;
      const stillThere = new Set(restored.rows.map((row) => row.id));
      const updates = filled.filter((update) => stillThere.has(update.rowId));
      if (updates.length) await run(() => specsUpdateRows(specId, number, { updates }));
      toast.success(`Column ${column.name} put back`);
    });
  };

  const rowLabel = (index: number) => {
    const first = valueOf(index, 0).trim();
    return `row ${index + 1}${first ? ` (${first})` : ""}`;
  };

  const dnd = useTableDnd({ lockedCount, moveColumn, moveRow });

  /** Save the text before or after the table (like cells: in order, no revision check). */
  const saveText = (texts: { textBefore?: string; textAfter?: string }) =>
    enqueue(() => specsUpdateTexts(specId, number, texts)).catch((error: unknown) =>
      toast.error(getApiErrorMessage(error)),
    );

  const buttons = (
    <>
      <Button variant="tint" className="btn-add-column" onClick={() => void addColumn()}>
        <Columns3 aria-hidden />
        Add column
      </Button>
      <Button
        variant="tint"
        className="btn-add-row"
        onClick={() => void addRow()}
        disabled={columns.length === 0}
        title={columns.length === 0 ? "Add a column first" : undefined}
      >
        <Rows3 aria-hidden />
        Add row
      </Button>
      {rows.length > 0 && (
        <CommentsButton openThreads={comments.openThreads} onClick={() => comments.openPanel(null)} />
      )}
    </>
  );
  const canFinish = columns.length > 0 && rows.length > 0;

  return (
    <div className={cn("grid gap-6", comments.roomForPanel)}>
      <TextBlock
        name="text before the table"
        value={version.textBefore}
        onSave={(value) => saveText({ textBefore: value })}
      />
      <Card>
        <CardHeader>
          <CardTitle>Specification table</CardTitle>
          <CardDescription>
            Add columns and rows, then click a cell to type, or paste a block copied from Excel. Enter saves and moves
            down, Tab moves right, Esc cancels. Locking a column freezes it and every column to its left.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {columns.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">{buttons}</div>
          ) : (
            <DndContext {...dnd.contextProps}>
              <ZoomableTableFrame
                toolbarStart={buttons}
                toolbarStatus={<SaveStatus inFlight={inFlight} failed={failed} />}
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
                          <DropTh
                            key={column.id}
                            dropId={`column:${column.id}`}
                            item={{ kind: "column", index }}
                            scope="col"
                            style={cellStyle(index)}
                            className={cn(
                              "group/col relative bg-muted px-3 py-2 text-left align-middle",
                              cellClass(index),
                              dnd.columnDropLine(index),
                              dnd.isDragged("column", index) && "opacity-40",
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
                              <ColumnMenu
                                column={column}
                                index={index}
                                columnCount={columns.length}
                                lockedCount={lockedCount}
                                onChangeType={(type) => changeType(column, type)}
                                onEditList={() => setListColumn(column)}
                                onRename={() => setRenamingId(column.id)}
                                onMove={(to) => moveColumn(index, to)}
                                onLock={(locked) => setLock(index, locked)}
                                onDelete={() => setDeletingColumn(column)}
                              />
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
                            No rows yet. Use <span className="font-medium text-foreground">Add row</span>, or paste rows
                            copied from Excel into a cell once there is one.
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
                              dnd.isDragged("row", r) && "opacity-40",
                            )}
                          >
                            <td
                              style={rowNumberStyle}
                              className={cn("z-10 bg-card px-0.5 py-1.5 align-top", rowNumberClass, dnd.rowDropLine(r))}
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
                                <RowMenu
                                  index={r}
                                  rowCount={rows.length}
                                  open={rowMenuIndex === r}
                                  onOpenChange={(open) => setRowMenuIndex(open ? r : null)}
                                  onInsert={(position) => void addRow(position)}
                                  onDuplicate={() => void addRow(r + 1, row.id)}
                                  onMove={(to) => moveRow(r, to)}
                                  onDelete={() => setDeletingRow(r)}
                                  onComment={
                                    comments.canComment
                                      ? () => comments.openPanel({ rowId: row.id, columnId: null })
                                      : undefined
                                  }
                                />
                              </div>
                              {/* Threads on the whole row (new ones start from its menu: hover shows its actions here) */}
                              <CommentMarker
                                counts={comments.counts.get(targetKey({ rowId: row.id, columnId: null }))}
                                canComment={false}
                                label={targetLabel(version, { rowId: row.id, columnId: null })}
                                onOpen={() => comments.openPanel({ rowId: row.id, columnId: null })}
                                className="top-auto bottom-0.5"
                              />
                            </td>
                            {columns.map((column, c) => {
                              const cell = { row: r, col: c };
                              const target = { rowId: row.id, columnId: column.id };
                              const isEditing = editing?.cell.row === r && editing.cell.col === c;
                              return (
                                <EditableCell
                                  key={column.id}
                                  id={cellId(cell)}
                                  column={column}
                                  choices={choices[column.id] ?? null}
                                  rowNumber={r + 1}
                                  value={valueOf(r, c)}
                                  active={active?.row === r && active.col === c}
                                  tabStop={!active && r === 0 && c === 0}
                                  draft={isEditing ? editing.draft : null}
                                  style={cellStyle(c)}
                                  className={cn(
                                    c >= lockedCount && "relative",
                                    cellClass(c),
                                    dnd.columnDropLine(c),
                                    dnd.rowDropLine(r),
                                    dnd.isDragged("column", c) && "opacity-40",
                                    "group pr-7",
                                    comments.selected &&
                                      targetKey(comments.selected) === targetKey(target) &&
                                      "bg-accent",
                                  )}
                                  marker={
                                    <CommentMarker
                                      counts={comments.counts.get(targetKey(target))}
                                      canComment={comments.canComment}
                                      label={targetLabel(version, target)}
                                      onOpen={() => comments.openPanel(target)}
                                    />
                                  }
                                  onStartEditing={() => startEditing(cell)}
                                  onFocus={() => setActive(cell)}
                                  onKeyDown={(event) => onCellKeyDown(event, cell)}
                                  onPaste={(event) => paste(event, cell)}
                                  onSave={(value, move) => finishEditing(cell, value, move)}
                                  onCancel={() => setEditing(null)}
                                  onExpand={(draft) => {
                                    setEditing(null);
                                    setExpanded({ cell, draft });
                                  }}
                                />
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
                {dnd.dragging && (
                  <div className="flex w-fit items-center gap-2 rounded-md border bg-popover px-3 py-1.5 text-sm font-medium shadow-lg">
                    <GripVertical className="size-4 text-muted-foreground" aria-hidden />
                    {dnd.dragging.kind === "column"
                      ? columns[dnd.dragging.index]?.name
                      : `Row ${dnd.dragging.index + 1}${valueOf(dnd.dragging.index, 0) ? ` · ${valueOf(dnd.dragging.index, 0).split("\n")[0]}` : ""}`}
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
      {listColumn && (
        <ListColumnDialog
          column={listColumn}
          columns={columns}
          onClose={() => setListColumn(null)}
          onSave={(settings) => saveList(listColumn, settings)}
        />
      )}
      {deletingColumn && (
        <ConfirmDeleteDialog
          thing={`column ${deletingColumn.name}`}
          consequence="It's removed from the specification table, with everything filled in under it. You can undo it straight after."
          open
          onOpenChange={(open) => !open && setDeletingColumn(null)}
          onConfirm={() => deleteColumn(deletingColumn)}
        />
      )}
      {deletingRow !== null && rows[deletingRow] && (
        <ConfirmDeleteDialog
          thing={rowLabel(deletingRow)}
          consequence="Its values in every column are deleted too. You can undo it straight after."
          open
          onOpenChange={(open) => !open && setDeletingRow(null)}
          onConfirm={() => deleteRow(deletingRow)}
        />
      )}
      {comments.panel}
    </div>
  );
}
