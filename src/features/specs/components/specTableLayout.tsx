"use client";

import { Lock } from "lucide-react";
import { useRef } from "react";

import type { SpecColumn } from "@/api/generated/models";
import { TableZoomControls, useTableZoom } from "@/components/shared/data-table/TableZoom";
import { cn } from "@/lib/utils";
import { ROW_NUMBER_COLUMN } from "../content";

/**
 * Layout shared by the specification table's preview and editor: "#" and the locked
 * (frozen) columns are sticky on the left with fixed widths; the rest scroll.
 */
const ROW_NUMBER_WIDTH_REM = 3.5;
const LOCKED_WIDTH_REM = 11;

export function tableLayout(columns: SpecColumn[]) {
  const firstUnlocked = columns.findIndex((column) => !column.locked);
  const lockedCount = firstUnlocked === -1 ? columns.length : firstUnlocked;

  const rowNumberStyle: React.CSSProperties = {
    width: `${ROW_NUMBER_WIDTH_REM}rem`,
    minWidth: `${ROW_NUMBER_WIDTH_REM}rem`,
  };
  /** Sticky-left placement of a locked column, after "#" and the locked ones before it. */
  const cellStyle = (index: number): React.CSSProperties | undefined => {
    if (index >= lockedCount) return undefined;
    const width = `${LOCKED_WIDTH_REM}rem`;
    return { left: `${ROW_NUMBER_WIDTH_REM + index * LOCKED_WIDTH_REM}rem`, width, minWidth: width, maxWidth: width };
  };
  const cellClass = (index: number) =>
    index < lockedCount
      ? cn("sticky z-10", index === lockedCount - 1 ? "border-r-2" : "border-r")
      : cn("max-w-80 min-w-40 border-r", index === columns.length - 1 && "border-r-0");
  // The frozen part ends after "#" when nothing is locked
  const rowNumberClass = cn("sticky left-0", lockedCount === 0 ? "border-r-2" : "border-r");

  return { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass };
}

/** A column header: name, Mandatory/Optional, a tiny lock when locked, and optional actions. */
export function ColumnHeader({ column, children }: { column: SpecColumn; children?: React.ReactNode }) {
  return (
    <>
      {column.locked && (
        <Lock className="absolute top-1 left-1 size-2.5 text-muted-foreground" aria-label="Locked" role="img" />
      )}
      <div className="flex items-start justify-between gap-2">
        <div className="grid min-w-0 gap-0.5">
          <span className="truncate font-medium text-foreground">{column.name}</span>
          <span
            className={cn("text-xs font-normal", column.required ? "text-foreground" : "text-muted-foreground")}
          >
            {column.required ? "Mandatory" : "Optional"}
          </span>
        </div>
        {children}
      </div>
    </>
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
  zoomable?: boolean;
  /** The table; spread `tableProps` onto the <table> element. */
  children: (tableProps: { ref: React.RefObject<HTMLTableElement | null>; style?: React.CSSProperties }) => React.ReactNode;
  className?: string;
};

/** The scrolling frame around the specification table, with the toolbar and zoom above it. */
export function ZoomableTableFrame({ toolbarStart, toolbarStatus, zoomable = false, children, className }: ZoomableTableFrameProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const { zoom, setZoom, fit, stillWider } = useTableZoom(ZOOM_STORAGE_KEY);
  const applied = zoomable ? zoom : 1;

  return (
    <div className={cn("grid gap-2", className)}>
      {(toolbarStart || toolbarStatus || zoomable) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">{toolbarStart}</div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {toolbarStatus}
            {zoomable && (
              <TableZoomControls
                zoom={zoom}
                setZoom={setZoom}
                onFit={() => fit(scrollRef.current, tableRef.current)}
                stillWider={stillWider}
                label="specification table"
              />
            )}
          </div>
        </div>
      )}
      <div ref={scrollRef} className="overflow-x-auto rounded-xl border bg-card">
        {children({
          ref: tableRef,
          // CSS zoom (not a transform) so the layout shrinks too and the scrollbar goes once it fits
          style: applied === 1 ? undefined : { zoom: applied },
        })}
      </div>
    </div>
  );
}
