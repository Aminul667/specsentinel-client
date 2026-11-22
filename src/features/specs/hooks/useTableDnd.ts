"use client";

import {
  type DragOverEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useState } from "react";

import { type DragItem, dropSide } from "../components/tableDnd";

type TableDndOptions = {
  /** Columns can't be dropped among the locked (frozen) ones, the first `lockedCount`. */
  lockedCount: number;
  moveColumn: (from: number, to: number) => void;
  moveRow: (from: number, to: number) => void;
};

/**
 * Drag and drop for the specification table: columns by their header handle, rows by the
 * handle in "#". Gives the DndContext props, what's being dragged, and the line showing
 * where it would land.
 */
export function useTableDnd({ lockedCount, moveColumn, moveRow }: TableDndOptions) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<DragItem | null>(null);

  /** Where `dragging` would land on `target`: "before"/"after", or null if it can't go there. */
  const landing = (target: DragItem | null) => {
    if (!dragging || !target || target.kind !== dragging.kind) return null;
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

  const reset = () => {
    setDragging(null);
    setDropTarget(null);
  };

  const contextProps = {
    sensors,
    onDragStart: ({ active }: DragStartEvent) => setDragging(active.data.current as DragItem),
    onDragOver: ({ over }: DragOverEvent) => setDropTarget((over?.data.current as DragItem | undefined) ?? null),
    onDragEnd: () => {
      if (dragging && dropTarget && landing(dropTarget)) {
        if (dragging.kind === "column") moveColumn(dragging.index, dropTarget.index);
        else moveRow(dragging.index, dropTarget.index);
      }
      reset();
    },
    onDragCancel: reset,
  };

  /** True for the column or row being dragged (shown faded). */
  const isDragged = (kind: DragItem["kind"], index: number) => dragging?.kind === kind && dragging.index === index;

  return { contextProps, dragging, isDragged, columnDropLine, rowDropLine };
}
