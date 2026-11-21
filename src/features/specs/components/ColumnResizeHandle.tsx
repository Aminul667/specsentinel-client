"use client";

import { useRef } from "react";

import { clampColumnWidth } from "./specTableLayout";

const KEY_STEP = 10;

type ColumnResizeHandleProps = {
  /** e.g. "Resize column Label". */
  label: string;
  /** While dragging: the width so far. */
  onResize: (width: number) => void;
  /** Done dragging (or an arrow key): the width to save. */
  onCommit: (width: number) => void;
  /** Double-click: back to the automatic width. */
  onReset: () => void;
};

/**
 * The draggable right edge of a column header, as in a spreadsheet. Place it inside the
 * header cell (which must be positioned). Works under the table's zoom: the pointer's
 * movement is scaled back to the table's own pixels. Arrow keys resize it too.
 */
export function ColumnResizeHandle({ label, onResize, onCommit, onReset }: ColumnResizeHandleProps) {
  const drag = useRef<{ startX: number; startWidth: number; scale: number; width: number } | null>(null);

  /** The header cell's width in the table's own pixels, and how much the zoom scales it on screen. */
  const measure = (handle: HTMLElement) => {
    const cell = handle.parentElement;
    if (!cell) return null;
    const onScreen = cell.getBoundingClientRect().width;
    return { width: cell.offsetWidth, scale: cell.offsetWidth ? onScreen / cell.offsetWidth : 1 };
  };

  return (
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      tabIndex={0}
      title="Drag to resize · double-click for automatic width"
      onPointerDown={(event) => {
        const size = measure(event.currentTarget);
        if (!size) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, startWidth: size.width, scale: size.scale, width: size.width };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (!current) return;
        current.width = clampColumnWidth(current.startWidth + (event.clientX - current.startX) / current.scale);
        onResize(current.width);
      }}
      onPointerUp={() => {
        const current = drag.current;
        drag.current = null;
        if (current && current.width !== current.startWidth) onCommit(current.width);
      }}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const size = measure(event.currentTarget);
        if (!size) return;
        onCommit(clampColumnWidth(size.width + (event.key === "ArrowRight" ? KEY_STEP : -KEY_STEP)));
      }}
      className="absolute top-0 -right-1 z-20 h-full w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:transition-colors hover:after:bg-primary/60 focus-visible:after:bg-primary active:after:bg-primary"
    />
  );
}
