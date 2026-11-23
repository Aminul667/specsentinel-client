"use client";

import { ArrowDown, ArrowUp, Copy, MessageSquarePlus, Trash2 } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type RowMenuProps = {
  index: number;
  rowCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (position: number) => void;
  onDuplicate: () => void;
  onMove: (to: number) => void;
  onDelete: () => void;
  /** Comment on the whole row (left out for people who can't comment). */
  onComment?: () => void;
};

/**
 * A row's menu, opened by clicking its drag handle (a drag doesn't open it). Place it
 * inside a positioned element at the handle: an invisible anchor sets where it opens.
 */
export function RowMenu({
  index,
  rowCount,
  open,
  onOpenChange,
  onInsert,
  onDuplicate,
  onMove,
  onDelete,
  onComment,
}: RowMenuProps) {
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      {/* Only positions the menu; ignores the mouse so it never covers the handle */}
      <DropdownMenuTrigger asChild>
        <span className="pointer-events-none absolute top-0 left-0 size-6" aria-hidden tabIndex={-1} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuItem onSelect={() => onInsert(index)}>
          <ArrowUp aria-hidden />
          Insert row above
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onInsert(index + 1)}>
          <ArrowDown aria-hidden />
          Insert row below
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy aria-hidden />
          Duplicate
        </DropdownMenuItem>
        {onComment && (
          <DropdownMenuItem onSelect={onComment}>
            <MessageSquarePlus aria-hidden />
            Comment on row
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(index - 1)}>
          <ArrowUp aria-hidden />
          Move up
        </DropdownMenuItem>
        <DropdownMenuItem disabled={index === rowCount - 1} onSelect={() => onMove(index + 1)}>
          <ArrowDown aria-hidden />
          Move down
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 aria-hidden />
          Delete row
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
