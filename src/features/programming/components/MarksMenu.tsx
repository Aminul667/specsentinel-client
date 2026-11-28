"use client";

import {
  Ban,
  Check,
  CircleDot,
  FolderMinus,
  FolderPlus,
  Layers,
  Palette,
  Pipette,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import type { MarksUpdate, RowGroupRead, RowStatus } from "@/api/generated/models";
import { programmingUpdateMyMarksBodyNoteOneMax } from "@/api/generated/zod/programming/programming.zod";
import { AppForm, AppInputField, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { PRESET_ROWS, reservedColorReason, shared, STATUS_ORDER } from "../marks";
import { ColorDot } from "./ColorDot";
import { GroupDialog } from "./GroupDialog";
import type { Mark } from "./MarksTable";
import { StatusBadge } from "./StatusParts";

type MarksMenuProps = {
  /** The selected rows' marks: what the menu changes. */
  marks: Mark[];
  /** Your groups, to send the rows to. */
  groups: RowGroupRead[];
  /** What a right-click opens the menu on (the tables). */
  children: React.ReactNode;
  disabled?: boolean;
  onChange: (data: Omit<MarksUpdate, "rowIds">) => Promise<unknown>;
  /** A new group with the selected rows in it. */
  onCreateGroup: (group: { name: string; color: string }) => Promise<unknown>;
  onClearSelection: () => void;
};

/**
 * The right-click menu on the selected rows: their status, colour, note and group, for one
 * row or many at once. Ticks show the value the rows share.
 */
export function MarksMenu({
  marks,
  groups,
  children,
  disabled,
  onChange,
  onCreateGroup,
  onClearSelection,
}: MarksMenuProps) {
  const [dialog, setDialog] = useState<"color" | "note" | "group" | null>(null);
  const count = marks.length;
  const status = shared(marks.map((mark) => mark.status));
  const color = shared(marks.map((mark) => mark.color));
  const note = shared(marks.map((mark) => mark.note));
  const group = shared(marks.map((mark) => mark.groupId));
  const close = () => setDialog(null);
  /** From a menu item: a failure shows as a toast (forms show theirs under the fields). */
  const apply = (data: Omit<MarksUpdate, "rowIds">) =>
    void onChange(data).catch((error: unknown) => toast.error(getApiErrorMessage(error)));

  return (
    <>
      <ContextMenu modal={false}>
        <ContextMenuTrigger asChild disabled={disabled}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          {count === 0 ? (
            <ContextMenuLabel>Right-click a row to mark it</ContextMenuLabel>
          ) : (
            <>
              <ContextMenuLabel className="tabular-nums">
                {count === 1 ? "1 row selected" : `${count} rows selected`}
              </ContextMenuLabel>
              <ContextMenuSeparator />
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <CircleDot aria-hidden />
                  Status
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  <ContextMenuRadioGroup
                    value={status ?? ""}
                    onValueChange={(value) => apply({ status: value as RowStatus })}
                  >
                    {STATUS_ORDER.map((option) => (
                      <ContextMenuRadioItem key={option} value={option}>
                        <StatusBadge status={option} />
                      </ContextMenuRadioItem>
                    ))}
                  </ContextMenuRadioGroup>
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Palette aria-hidden />
                  Colour
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  {/* Soft and bold presets side by side */}
                  <div className="grid grid-cols-2 gap-x-1">
                    {PRESET_ROWS.map((row) => (
                      <ContextMenuGroup key={row.label} className="min-w-36">
                        <ContextMenuLabel>{row.label}</ContextMenuLabel>
                        {row.colors.map((option) => (
                          <ContextMenuItem key={option} onSelect={() => apply({ color: option })}>
                            <ColorDot color={option} className="size-4 rounded-sm" />
                            <span className="capitalize">{option}</span>
                            {color === option && <Check className="ml-auto" aria-label="Current" />}
                          </ContextMenuItem>
                        ))}
                      </ContextMenuGroup>
                    ))}
                  </div>
                  <ContextMenuSeparator />
                  <ContextMenuItem onSelect={() => setDialog("color")}>
                    <Pipette aria-hidden />
                    Custom colour…
                  </ContextMenuItem>
                  <ContextMenuItem onSelect={() => apply({ color: null })}>
                    <Ban aria-hidden />
                    No colour
                  </ContextMenuItem>
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuItem onSelect={() => setDialog("note")}>
                <StickyNote aria-hidden />
                {marks.some((mark) => mark.note) ? "Edit note…" : "Add note…"}
              </ContextMenuItem>
              {marks.some((mark) => mark.note) && (
                <ContextMenuItem onSelect={() => apply({ note: null })}>
                  <Trash2 aria-hidden />
                  Remove note
                </ContextMenuItem>
              )}
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Layers aria-hidden />
                  Group
                </ContextMenuSubTrigger>
                <ContextMenuSubContent className="w-56">
                  {groups.map((option) => (
                    <ContextMenuItem key={option.id} onSelect={() => apply({ groupId: option.id })}>
                      <ColorDot color={option.color} />
                      <span className="truncate">{option.name}</span>
                      {group === option.id && <Check className="ml-auto" aria-label="Current" />}
                    </ContextMenuItem>
                  ))}
                  {groups.length > 0 && <ContextMenuSeparator />}
                  <ContextMenuItem onSelect={() => setDialog("group")}>
                    <FolderPlus aria-hidden />
                    New group…
                  </ContextMenuItem>
                  {marks.some((mark) => mark.groupId) && (
                    <ContextMenuItem onSelect={() => apply({ groupId: null })}>
                      <FolderMinus aria-hidden />
                      Remove from group
                    </ContextMenuItem>
                  )}
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuSeparator />
              <ContextMenuItem onSelect={onClearSelection}>
                <X aria-hidden />
                Clear selection
              </ContextMenuItem>
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>

      <GroupDialog
        title="New group"
        description={
          count === 1
            ? "The row stays in the table and also shows in the group's own table below."
            : `The ${count} rows stay in the table and also show in the group's own table below.`
        }
        submitLabel="Create group"
        open={dialog === "group"}
        onOpenChange={(open) => !open && close()}
        onSubmit={onCreateGroup}
      />

      <FormDialog
        title={count === 1 ? "Colour this row" : `Colour ${count} rows`}
        description="Any colour except the statuses' greys, ambers, greens and reds."
        open={dialog === "color"}
        onOpenChange={(open) => !open && close()}
      >
        <AppForm
          schema={colorForm}
          defaultValues={{ color: color?.startsWith("#") ? color : "" }}
          onSubmit={async (values) => {
            await onChange({ color: values.color.toLowerCase() });
            close();
          }}
        >
          <AppInputField name="color" label="Colour" type="color" className="h-10 w-20 cursor-pointer p-1" />
          <AppSubmitButton>Use this colour</AppSubmitButton>
        </AppForm>
      </FormDialog>

      <FormDialog
        title={count === 1 ? "Note on this row" : `Note on ${count} rows`}
        description="Only you see it, in your own workspace."
        open={dialog === "note"}
        onOpenChange={(open) => !open && close()}
      >
        <AppForm
          schema={noteForm}
          defaultValues={{ note: note ?? "" }}
          onSubmit={async (values) => {
            await onChange({ note: values.note.trim() || null });
            close();
          }}
        >
          <AppTextareaField name="note" label="Note" rows={4} placeholder="e.g. Waiting for the EX update" />
          <div className="flex flex-wrap gap-2">
            <AppSubmitButton>Save note</AppSubmitButton>
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </AppForm>
      </FormDialog>
    </>
  );
}

const colorForm = z.object({
  color: z.string().superRefine((value, context) => {
    const reason = reservedColorReason(value);
    if (reason) context.addIssue({ code: "custom", message: reason });
  }),
});
const noteForm = z.object({ note: z.string().max(programmingUpdateMyMarksBodyNoteOneMax) });
