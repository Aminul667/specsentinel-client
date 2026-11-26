"use client";

import { Shrink, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useStoredState } from "@/hooks/useStoredState";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1;
const STEP = 0.1;

const clamp = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom * 100) / 100));
const parseZoom = (stored: string) => (Number(stored) ? clamp(Number(stored)) : undefined);

/**
 * Zoom for one wide table, remembered in this browser under `storageKey`.
 * Apply `zoom` as the table's CSS `zoom`, so its layout (and scrollbar) shrinks too.
 * Only for components that render in the browser (after their data loads), as it reads storage.
 */
export function useTableZoom(storageKey: string) {
  const [zoom, storeZoom] = useStoredState(storageKey, MAX_ZOOM, parseZoom);
  // Set when "Fit" can't fit the table even at the smallest zoom
  const [stillWider, setStillWider] = useState(false);

  const setZoom = (next: number) => {
    storeZoom(clamp(next));
    setStillWider(false);
  };

  /** The zoom at which `table` fits the visible width of `container` (never above 100%). */
  const fit = (container: HTMLElement | null, table: HTMLElement | null) => {
    if (!container || !table) return;
    const naturalWidth = table.getBoundingClientRect().width / zoom;
    if (!naturalWidth) return;
    const wanted = Math.floor((container.clientWidth / naturalWidth) * 100) / 100;
    setZoom(wanted);
    setStillWider(wanted < MIN_ZOOM);
  };

  return { zoom, setZoom, fit, stillWider };
}

type TableZoomControlsProps = {
  zoom: number;
  setZoom: (zoom: number) => void;
  onFit: () => void;
  stillWider: boolean;
  /** What's being zoomed, for screen readers, e.g. "specification table". */
  label: string;
};

/** − 80% + · Fit · 100%: zoom buttons for one table. */
export function TableZoomControls({ zoom, setZoom, onFit, stillWider, label }: TableZoomControlsProps) {
  const percent = Math.round(zoom * 100);

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {stillWider && (
        <span className="text-xs text-muted-foreground" role="status">
          Zoomed to {Math.round(MIN_ZOOM * 100)}%; the table is still wider
        </span>
      )}
      <div role="group" aria-label={`Zoom the ${label}`} className="flex items-center gap-0.5 rounded-lg border p-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => setZoom(zoom - STEP)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut aria-hidden />
        </Button>
        <span className="w-11 text-center text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {percent}%
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => setZoom(zoom + STEP)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn aria-hidden />
        </Button>
        <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={onFit}
          title="Fit the table to the width"
        >
          <Shrink aria-hidden />
          Fit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => setZoom(MAX_ZOOM)}
          disabled={zoom === MAX_ZOOM}
          title="Back to normal size"
        >
          100%
        </Button>
      </div>
    </div>
  );
}
