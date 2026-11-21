"use client";

import { EditorContent } from "@tiptap/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { editorValue, RichTextToolbar, useRichTextEditor } from "./richTextEditing";

type RichTextDialogProps = {
  /** e.g. "Derivation · row 3 (DV)". */
  title: string;
  /** What the cell holds now (saved), to tell whether anything changed. */
  savedValue: string;
  /** Where editing starts: the saved value, or what was typed in the cell before expanding. */
  draft: string;
  onSave: (value: string) => void;
  onClose: () => void;
};

/**
 * The large editor for a rich-text cell, opened with ⤢ from the cell's quick editor:
 * room to write, Save / Cancel, and a check before throwing away changes.
 */
export function RichTextDialog({ title, savedValue, draft, onSave, onClose }: RichTextDialogProps) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const editor = useRichTextEditor({
    value: draft,
    label: title,
    className: "min-h-[40dvh] px-4 py-3",
    onKeyDown: (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        onSave(editorValue(editor));
        return true;
      }
      return false;
    },
  });

  /** Close, but ask first if there are changes that would be lost. */
  const requestClose = () => {
    if (editorValue(editor) !== savedValue) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Ctrl+Enter saves. Enter starts a new paragraph.</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <RichTextToolbar editor={editor} />
          <div className="min-h-0 flex-1 overflow-y-auto">
            <EditorContent editor={editor} />
          </div>
        </div>

        {confirmingDiscard ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2"
          >
            <span className="text-sm">Discard your changes?</span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmingDiscard(false)} autoFocus>
                Keep editing
              </Button>
              <Button variant="destructive" size="sm" onClick={onClose}>
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={requestClose}>
              Cancel
            </Button>
            <Button onClick={() => onSave(editorValue(editor))}>Save</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
