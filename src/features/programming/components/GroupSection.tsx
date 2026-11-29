"use client";

import { MoreHorizontal, Pencil, SquareActivity, Trash2 } from "lucide-react";
import { useState } from "react";

import type { RowGroupRead, RowStatus } from "@/api/generated/models";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUS_ORDER } from "../marks";
import { GroupDialog } from "./GroupDialog";
import { StatusBadge } from "./StatusParts";
import { TableSection } from "./TableSection";

type GroupSectionProps = {
  group: RowGroupRead;
  rowCount: number;
  /** The status all its rows share, if they do. */
  status: RowStatus | null;
  /** The group's table. */
  children: React.ReactNode;
  /** Every row of the group to this status. */
  onStatus: (status: RowStatus) => void;
  onEdit: (values: { name: string; color: string }) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
};

/**
 * One of your groups below the full table: its name and colour, collapsible, with its table and
 * a menu to set all its rows' status, rename or recolour it, or delete it.
 */
export function GroupSection({ group, rowCount, status, children, onStatus, onEdit, onDelete }: GroupSectionProps) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  return (
    <>
      <TableSection
        title={group.name}
        color={group.color}
        rowCount={rowCount}
        actions={
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Group ${group.name}: actions`}>
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuSub>
                <DropdownMenuSubTrigger disabled={rowCount === 0}>
                  <SquareActivity aria-hidden />
                  Status of all its rows
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup value={status ?? ""} onValueChange={(value) => onStatus(value as RowStatus)}>
                    {STATUS_ORDER.map((option) => (
                      <DropdownMenuRadioItem key={option} value={option}>
                        <StatusBadge status={option} />
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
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
        }
      >
        {children}
      </TableSection>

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
