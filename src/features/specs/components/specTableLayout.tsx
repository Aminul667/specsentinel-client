"use client";

import { Lock } from "lucide-react";
import { useRef } from "react";

import type { SpecColumn } from "@/api/generated/models";
import { TableZoomControls, useTableZoom } from "@/components/shared/data-table/TableZoom";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { COLUMN_TYPES } from "../columnTypes";
import { cellValues, type ListChoices } from "../lists";
import { ROW_NUMBER_COLUMN } from "../content";
import { RichTextView } from "../richText";

/**
 * Layout of the editable specification table: "#" and the locked (frozen) columns are
 * sticky on the left with fixed widths; the rest scroll.
 */
// "#" holds the row number, or on hover the row's drag handle and delete
const ROW_NUMBER_WIDTH_PX = 60;
// A locked column without a width of its own (sticky columns need a width to stack)
const LOCKED_DEFAULT_WIDTH_PX = 176;
// Limits for dragging a column's edge (same as the API)
export const MIN_COLUMN_WIDTH = 80;
export const MAX_COLUMN_WIDTH = 800;

export const clampColumnWidth = (width: number) =>
  Math.round(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)));

/** `columns` may carry a width being dragged (not saved yet): it's used like a saved one. */
export function tableLayout(columns: SpecColumn[]) {
  const firstUnlocked = columns.findIndex((column) => !column.locked);
  const lockedCount = firstUnlocked === -1 ? columns.length : firstUnlocked;
  const widthOf = (index: number) => columns[index]?.width ?? (index < lockedCount ? LOCKED_DEFAULT_WIDTH_PX : null);

  const rowNumberStyle: React.CSSProperties = { width: ROW_NUMBER_WIDTH_PX, minWidth: ROW_NUMBER_WIDTH_PX };
  /** A column's width (if set), and for a locked one its sticky place after "#" and the locked ones before it. */
  const cellStyle = (index: number): React.CSSProperties | undefined => {
    const width = widthOf(index);
    const sized = width === null ? undefined : { width, minWidth: width, maxWidth: width };
    if (index >= lockedCount) return sized;
    let left = ROW_NUMBER_WIDTH_PX;
    for (let i = 0; i < index; i += 1) left += widthOf(i) ?? 0;
    return { ...sized, left };
  };
  const cellClass = (index: number) =>
    index < lockedCount
      ? cn("sticky z-10", index === lockedCount - 1 ? "border-r-2" : "border-r")
      : cn("border-r", widthOf(index) === null && "max-w-80 min-w-40", index === columns.length - 1 && "border-r-0");
  // The frozen part ends after "#" when nothing is locked
  const rowNumberClass = cn("sticky left-0", lockedCount === 0 ? "border-r-2" : "border-r");

  return { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass };
}

type ColumnHeaderProps = {
  column: SpecColumn;
  /** Replaces the plain name, e.g. with an in-place rename field. */
  title?: React.ReactNode;
  /** Shown on the right, e.g. the column's ⋯ menu. */
  children?: React.ReactNode;
};

/** A column header: its type icon and name, a tiny lock when locked, and optional actions. */
export function ColumnHeader({ column, title, children }: ColumnHeaderProps) {
  const type = COLUMN_TYPES[column.type];
  const TypeIcon = type.icon;
  return (
    <>
      {column.locked && (
        <Lock className="absolute top-1 left-1 size-2.5 text-muted-foreground" aria-label="Locked" role="img" />
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <TypeIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label={type.label} role="img" />
          <div className="min-w-0 flex-1">
            {title ?? <span className="block truncate font-medium">{column.name}</span>}
          </div>
        </div>
        {children}
      </div>
    </>
  );
}

type CellValueProps = { column: SpecColumn; choices: ListChoices | null; value: string };

/**
 * A cell's value as shown in the table: text (first line), rich text formatted, a list cell's
 * values as badges (marked when not in the list).
 */
export function CellValue({ column, choices, value }: CellValueProps) {
  if (choices) {
    return (
      <span className="flex flex-wrap gap-1">
        {cellValues(value, choices.multiple).map((item) => {
          const known = choices.values.includes(item);
          return (
            <Badge
              key={item}
              variant="outline"
              className={cn("max-w-full", !known && "border-dashed border-destructive/60 text-destructive")}
              title={known ? undefined : "Not in this column's list"}
            >
              <span className="truncate">{item}</span>
            </Badge>
          );
        })}
      </span>
    );
  }
  if (column.type === "rich_text") {
    // Formatted, clipped to a few lines in the table (the editor shows it all)
    return value ? <RichTextView value={value} className="line-clamp-4" /> : null;
  }
  return (
    <span className="block truncate" title={value.includes("\n") || value.length > 40 ? value : undefined}>
      {value.split("\n")[0]}
    </span>
  );
}

/** The "#" header cell. */
export function RowNumberHeader({ style, className }: { style: React.CSSProperties; className: string }) {
  return (
    <th scope="col" style={style} className={cn("z-20 bg-muted px-3 py-2.5 text-left align-top", className)}>
      <span className="font-medium">{ROW_NUMBER_COLUMN}</span>
      <span className="sr-only">Row number</span>
    </th>
  );
}

const ZOOM_STORAGE_KEY = "specsentinel.specTableZoom";

type ZoomableTableFrameProps = {
  /** Buttons on the left of the toolbar (zoom is on the right). */
  toolbarStart?: React.ReactNode;
  /** Shown before the zoom controls, e.g. "Saved". */
  toolbarStatus?: React.ReactNode;
  /** The table; spread `tableProps` onto the <table> element. */
  children: (tableProps: {
    ref: React.RefObject<HTMLTableElement | null>;
    style?: React.CSSProperties;
  }) => React.ReactNode;
};

/** The scrolling frame around the specification table, with the toolbar and zoom above it. */
export function ZoomableTableFrame({ toolbarStart, toolbarStatus, children }: ZoomableTableFrameProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const { zoom, setZoom, fit, stillWider } = useTableZoom(ZOOM_STORAGE_KEY);

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">{toolbarStart}</div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {toolbarStatus}
          <TableZoomControls
            zoom={zoom}
            setZoom={setZoom}
            onFit={() => fit(scrollRef.current, tableRef.current)}
            stillWider={stillWider}
            label="specification table"
          />
        </div>
      </div>
      {/* Room above the table for the column actions that float over its top edge */}
      <div ref={scrollRef} className="overflow-x-auto pt-4">
        {/* The border sits on the table, not the scrolling area, so actions can float above it
            (the rounded corners are given to the corner cells; clipping would hide those actions) */}
        <div className="w-fit min-w-full rounded-xl border bg-card [&_tbody_tr:last-child_td:first-child]:rounded-bl-xl [&_tbody_tr:last-child_td:last-child]:rounded-br-xl [&_thead_th:first-child]:rounded-tl-xl [&_thead_th:last-child]:rounded-tr-xl">
          {children({
            ref: tableRef,
            // CSS zoom (not a transform) so the layout shrinks too and the scrollbar goes once it fits
            style: zoom === 1 ? undefined : { zoom },
          })}
        </div>
      </div>
    </div>
  );
}
