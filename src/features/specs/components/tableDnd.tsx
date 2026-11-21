"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";

/** What's being dragged or dropped on: a column or a row, at its index. */
export type DragItem = { kind: "column" | "row"; index: number };

type DragHandleProps = {
  id: string;
  item: DragItem;
  /** e.g. "Drag column Label to reorder". */
  label: string;
  /** Tooltip; defaults to "Drag to reorder". */
  title?: string;
  /** A click (pressing without dragging), e.g. to open the row's menu. */
  onClick?: () => void;
};

/** The ⋮⋮ handle that starts dragging a column or row. */
export function DragHandle({ id, item, label, title = "Drag to reorder", onClick }: DragHandleProps) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id, data: item });
  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-label={label}
      title={title}
      onClick={onClick}
      className="flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  );
}

type DropThProps = React.ComponentProps<"th"> & { dropId: string; item: DragItem };

/** A column header that columns can be dropped on. */
export function DropTh({ dropId, item, ...props }: DropThProps) {
  const { setNodeRef } = useDroppable({ id: dropId, data: item });
  return <th ref={setNodeRef} {...props} />;
}

type DropTrProps = React.ComponentProps<"tr"> & { dropId: string; item: DragItem };

/** A row that rows can be dropped on. */
export function DropTr({ dropId, item, ...props }: DropTrProps) {
  const { setNodeRef } = useDroppable({ id: dropId, data: item });
  return <tr ref={setNodeRef} {...props} />;
}

/**
 * Where a dragged item lands: shown as a line before or after the item it's over
 * (after when moving forward, before when moving back).
 */
export function dropSide(from: number, over: number): "before" | "after" | null {
  if (from === over) return null;
  return from < over ? "after" : "before";
}
