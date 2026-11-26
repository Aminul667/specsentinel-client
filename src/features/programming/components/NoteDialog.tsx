"use client";

import { StickyNote } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { AppForm, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";

const noteForm = z.object({ note: z.string().max(5000) });

type NoteDialogProps = {
  /** How many rows it's for, and their note when they share one. */
  count: number;
  current: string;
  disabled?: boolean;
  onSave: (note: string | null) => Promise<unknown>;
};

/** A note on the selected rows (one note for all of them), or removing it. */
export function NoteDialog({ count, current, disabled, onSave }: NoteDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title={count === 1 ? "Note on this row" : `Note on ${count} rows`}
      description="Only you see it, in your own workspace."
      trigger={
        <Button variant="outline" size="sm" disabled={disabled}>
          <StickyNote aria-hidden />
          Note
        </Button>
      }
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={noteForm}
        defaultValues={{ note: current }}
        onSubmit={async (values) => {
          await onSave(values.note.trim() || null);
          setOpen(false);
        }}
      >
        <AppTextareaField name="note" label="Note" rows={4} placeholder="e.g. Waiting for the EX update" />
        <div className="flex flex-wrap gap-2">
          <AppSubmitButton>Save note</AppSubmitButton>
          {current && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                await onSave(null);
                setOpen(false);
              }}
            >
              Remove note
            </Button>
          )}
        </div>
      </AppForm>
    </FormDialog>
  );
}
