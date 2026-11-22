"use client";

import { ArrowLeft, ArrowRight, Check, ListChecks, Lock, LockOpen, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import type { ColumnType, SpecColumn } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { COLUMN_TYPES, type FieldTypeInfo } from "../columnTypes";

type ColumnMenuProps = {
  column: SpecColumn;
  index: number;
  columnCount: number;
  /** The first `lockedCount` columns are locked (frozen); nothing moves in among them. */
  lockedCount: number;
  /** Text or rich text (status opens its values dialog through `onEditStatus`). */
  onChangeType: (type: Exclude<ColumnType, "status">) => void;
  onEditStatus: () => void;
  onRename: () => void;
  onMove: (to: number) => void;
  onLock: (locked: boolean) => void;
  onDelete: () => void;
};

/** A column header's ⋯ menu: its field type, then column actions, then delete. */
export function ColumnMenu({
  column,
  index,
  columnCount,
  lockedCount,
  onChangeType,
  onEditStatus,
  onRename,
  onMove,
  onLock,
  onDelete,
}: ColumnMenuProps) {
  return (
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
          {(Object.keys(COLUMN_TYPES) as ColumnType[]).map((type) => (
            <DropdownMenuItem
              key={type}
              className="items-start gap-3 py-2"
              onSelect={() => (type === "status" ? onEditStatus() : onChangeType(type))}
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
        <DropdownMenuItem onSelect={onRename}>
          <Pencil aria-hidden />
          Rename
        </DropdownMenuItem>
        {column.type === "status" && (
          <DropdownMenuItem onSelect={onEditStatus}>
            <ListChecks aria-hidden />
            Edit status values
          </DropdownMenuItem>
        )}
        <DropdownMenuItem disabled={column.locked || index <= lockedCount} onSelect={() => onMove(index - 1)}>
          <ArrowLeft aria-hidden />
          Move left
        </DropdownMenuItem>
        <DropdownMenuItem disabled={column.locked || index === columnCount - 1} onSelect={() => onMove(index + 1)}>
          <ArrowRight aria-hidden />
          Move right
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onLock(!column.locked)}>
          {column.locked ? <LockOpen aria-hidden /> : <Lock aria-hidden />}
          {column.locked ? "Unlock" : "Lock"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={column.locked} onSelect={onDelete}>
          <Trash2 aria-hidden />
          {column.locked ? "Unlock to delete" : "Delete"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
