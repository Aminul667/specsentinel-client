"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import type { RowGroupRead } from "@/api/generated/models";
import { CollapsibleCard } from "@/components/shared/CollapsibleCard";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ColorDot } from "./ColorDot";
import { GroupDialog } from "./GroupDialog";

type GroupSectionProps = {
  group: RowGroupRead;
  rowCount: number;
  /** The group's table. */
  children: React.ReactNode;
  onEdit: (values: { name: string; color: string }) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
};

/** One of your groups below the full table: its name and colour, collapsible, with its table. */
export function GroupSection({ group, rowCount, children, onEdit, onDelete }: GroupSectionProps) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const rows = rowCount === 1 ? "1 row" : `${rowCount} rows`;
  return (
    <>
      <CollapsibleCard
        title={group.name}
        marker={<ColorDot color={group.color} className="size-3.5" />}
        summary={rows}
        defaultOpen
        actions={
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground tabular-nums">{rows}</span>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Group ${group.name}: actions`}>
                  <MoreHorizontal aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setDialog("edit")}>
                  <Pencil aria-hidden />
                  Rename or recolour…
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                  <Trash2 aria-hidden />
                  Delete group…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      >
        {children}
      </CollapsibleCard>

      <GroupDialog
        title="Edit group"
        description="Its rows stay as they are."
        submitLabel="Save"
        current={{ name: group.name, color: group.color }}
        open={dialog === "edit"}
        onOpenChange={(open) => !open && setDialog(null)}
        onSubmit={onEdit}
      />
      <ConfirmDeleteDialog
        thing={`group ${group.name}`}
        consequence="Its rows stay in your workspace with their status, colour and note; they're just no longer grouped."
        open={dialog === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        onConfirm={onDelete}
      />
    </>
  );
}
