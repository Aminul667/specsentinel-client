"use client";

import { LoaderCircle, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  centred,
  clampOffset,
  cropArea,
  MAX_ZOOM,
  MIN_ZOOM,
  type Offset,
  shownSize,
  type Size,
  zoomAround,
} from "../crop";

const VIEW = 288; // the square view, in pixels; the avatar's circle is drawn in it
const OUTPUT_MAX = 1024; // the cropped square is at most this many pixels across

type PhotoCropDialogProps = {
  /** The picked photo (an object URL); the dialog is open while there is one. */
  src: string | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (file: File) => void;
};

/**
 * Before uploading: move (drag, or arrow keys) and zoom (slider or mouse wheel) the photo until
 * the circle shows what you want; that square is cut out here and uploaded.
 */
export function PhotoCropDialog({ src, saving, onCancel, onSave }: PhotoCropDialogProps) {
  const [image, setImage] = useState<(Size & { element: HTMLImageElement }) | null>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; from: Offset } | null>(null);

  const changeZoom = (next: number) => {
    if (!image) return;
    const to = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    setOffset(zoomAround(offset, image, VIEW, zoom, to));
    setZoom(to);
  };
  const move = (to: Offset) => image && setOffset(clampOffset(to, image, VIEW, zoom));
  const shown = image ? shownSize(image, VIEW, zoom) : null;

  return (
    <Dialog open={src !== null} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust your photo</DialogTitle>
          <DialogDescription>Drag to move it and zoom until the circle shows what you want.</DialogDescription>
        </DialogHeader>

        <div className="grid justify-items-center gap-4">
          <div
            tabIndex={0}
            role="group"
            aria-label="Photo position: drag it, or use the arrow keys"
            className="relative size-72 cursor-grab touch-none overflow-hidden rounded-lg bg-muted outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, y: event.clientY, from: offset };
            }}
            onPointerMove={(event) => {
              const start = drag.current;
              if (start) move({ x: start.from.x + event.clientX - start.x, y: start.from.y + event.clientY - start.y });
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onWheel={(event) => changeZoom(zoom - event.deltaY / 500)}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 40 : 10;
              const by: Record<string, Offset> = {
                ArrowLeft: { x: step, y: 0 },
                ArrowRight: { x: -step, y: 0 },
                ArrowUp: { x: 0, y: step },
                ArrowDown: { x: 0, y: -step },
              };
              const delta = by[event.key];
              if (!delta) return;
              event.preventDefault();
              move({ x: offset.x + delta.x, y: offset.y + delta.y });
            }}
          >
            {src && (
              // eslint-disable-next-line @next/next/no-img-element -- a local object URL, drawn by hand
              <img
                src={src}
                alt=""
                draggable={false}
                onLoad={(event) => {
                  const element = event.currentTarget;
                  const size = { width: element.naturalWidth, height: element.naturalHeight };
                  setImage({ ...size, element });
                  setZoom(MIN_ZOOM);
                  setOffset(centred(size, VIEW, MIN_ZOOM));
                }}
                className="pointer-events-none absolute max-w-none"
                style={
                  shown
                    ? { left: offset.x, top: offset.y, width: shown.width, height: shown.height }
                    : { visibility: "hidden" }
                }
              />
            )}
            {/* The avatar's circle; outside it is dimmed */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_var(--color-overlay)] ring-2 ring-background"
            />
          </div>

          <label className="flex w-72 items-center gap-2 text-muted-foreground">
            <ZoomOut className="size-4 shrink-0" aria-hidden />
            <input
              type="range"
              aria-label="Zoom"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              disabled={!image}
              onChange={(event) => changeZoom(Number(event.target.value))}
              className="w-full accent-primary"
            />
            <ZoomIn className="size-4 shrink-0" aria-hidden />
          </label>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!image || saving}
            onClick={async () => {
              if (image) onSave(await croppedPhoto(image.element, cropArea(offset, image, VIEW, zoom)));
            }}
          >
            {saving && <LoaderCircle className="animate-spin" aria-hidden />}
            Save photo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The chosen square of the photo as a file (WebP where the browser can make one, else PNG). */
async function croppedPhoto(image: HTMLImageElement, area: { x: number; y: number; size: number }): Promise<File> {
  const size = Math.min(OUTPUT_MAX, Math.round(area.size));
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas.getContext("2d")?.drawImage(image, area.x, area.y, area.size, area.size, 0, 0, size, size);
  const blob = (await toBlob(canvas, "image/webp")) ?? (await toBlob(canvas, "image/png"));
  if (!blob) throw new Error("Couldn't prepare the photo");
  const type = blob.type === "image/webp" ? "image/webp" : "image/png";
  return new File([blob], type === "image/webp" ? "photo.webp" : "photo.png", { type });
}

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
