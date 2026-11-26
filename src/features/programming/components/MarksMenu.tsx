"use client";

import { Ban, Check, CircleDot, Palette, Pipette, StickyNote, Trash2, X } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import type { MarksUpdate, RowMarkRead, RowStatus } from "@/api/generated/models";
import { programmingUpdateMyMarksBodyNoteOneMax } from "@/api/generated/zod/programming/programming.zod";
import { AppForm, AppInputField, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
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
import { cn } from "@/lib/utils";
import { PRESET_COLORS, PRESETS, reservedColorReason, shared, STATUS_ORDER } from "../marks";
import { StatusBadge } from "./StatusParts";

type Mark = Pick<RowMarkRead, "status" | "color" | "note">;

type MarksMenuProps = {
  /** The selected rows' marks: what the menu changes. */
  marks: Mark[];
  /** What a right-click opens the menu on (the table body). */
  children: React.ReactNode;
  disabled?: boolean;
  onChange: (data: Omit<MarksUpdate, "rowIds">) => Promise<unknown>;
  onClearSelection: () => void;
};

/**
 * The right-click menu on the selected rows: their status, colour and note, for one row or
 * many at once. Ticks show the value the rows share.
 */
export function MarksMenu({ marks, children, disabled, onChange, onClearSelection }: MarksMenuProps) {
  const [dialog, setDialog] = useState<"color" | "note" | null>(null);
  const count = marks.length;
  const status = shared(marks.map((mark) => mark.status));
  const color = shared(marks.map((mark) => mark.color));
  const note = shared(marks.map((mark) => mark.note));
  const close = () => setDialog(null);
  /** From a menu item: a failure has already been shown (a toast), nothing more to do. */
  const apply = (data: Omit<MarksUpdate, "rowIds">) => void onChange(data).catch(() => undefined);

  return (
    <>
      <ContextMenu modal={false}>
        <ContextMenuTrigger asChild disabled={disabled}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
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
            <ContextMenuSubContent className="w-48">
              {PRESET_COLORS.map((option) => (
                <ContextMenuItem key={option} onSelect={() => apply({ color: option })}>
                  <span className={cn("size-4 rounded-sm border", PRESETS[option].swatch)} aria-hidden />
                  <span className="capitalize">{option}</span>
                  {color === option && <Check className="ml-auto" aria-label="Current" />}
                </ContextMenuItem>
              ))}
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
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={onClearSelection}>
            <X aria-hidden />
            Clear selection
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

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
