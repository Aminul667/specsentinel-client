"use client";

import { EditorContent, useEditorState } from "@tiptap/react";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { DeleteIconButton } from "@/components/shared/DeleteIconButton";
import { editorValue, RichTextToolbar, useRichTextEditor } from "./richTextEditing";

const SAVE_AFTER_MS = 800;

type TextBlockProps = {
  /** What it is, e.g. "text before the table" (used in labels and the confirmation). */
  name: string;
  /** The saved value (rich-text JSON), or "" when there's none. */
  value: string;
  /** Saves a new value ("" removes the text). */
  onSave: (value: string) => Promise<unknown>;
};

/**
 * Optional rich text around the specification table, added like a Notion block: a faint
 * "+ Add …" line until clicked, then a borderless writing area with its toolbar shown while
 * typing. Saves on its own shortly after typing stops, and when it loses focus.
 */
export function TextBlock({ name, value, onSave }: TextBlockProps) {
  const [open, setOpen] = useState(value !== "");
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  if (!open && !value) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-3 rounded-md py-1 text-sm text-muted-foreground opacity-60 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden className="h-px flex-1 bg-border" />
        <span className="flex items-center gap-1.5">
          <Plus className="size-4" aria-hidden />
          Add {name}
        </span>
        <span aria-hidden className="h-px flex-1 bg-border" />
      </button>
    );
  }

  return (
    <>
      <TextBlockEditor
        name={name}
        value={value}
        onSave={onSave}
        onRemove={() => (value ? setConfirmingRemove(true) : setOpen(false))}
      />
      {confirmingRemove && (
        <ConfirmDeleteDialog
          thing={`the ${name}`}
          consequence="Its text is removed from this version."
          open
          onOpenChange={(next) => !next && setConfirmingRemove(false)}
          onConfirm={async () => {
            await onSave("");
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function TextBlockEditor({ name, value, onSave, onRemove }: TextBlockProps & { onRemove: () => void }) {
  const lastSaved = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Only a block just added takes the focus (a saved one shouldn't when the page opens)
  const editor = useRichTextEditor({ value, label: name, className: "min-h-10 px-1 py-1.5", autofocus: !value });
  const isEmpty = useEditorState({ editor, selector: ({ editor: current }) => current?.isEmpty ?? true });

  /** Save now if the text changed since the last save. */
  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = editorValue(editor);
    if (next === lastSaved.current) return;
    lastSaved.current = next;
    void onSave(next);
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });

  // Save a moment after typing stops; and whatever's left when the block goes away
  useEffect(() => {
    if (!editor) return;
    const schedule = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => flushRef.current(), SAVE_AFTER_MS);
    };
    editor.on("update", schedule);
    return () => {
      editor.off("update", schedule);
      flushRef.current();
    };
  }, [editor]);

  return (
    <section
      aria-label={name}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) flush();
      }}
      className="group/text relative rounded-lg border border-transparent px-2 py-1 transition-colors focus-within:border-border focus-within:bg-card hover:border-border/60"
    >
      {/* The toolbar shows while writing */}
      <div className="mr-9 hidden overflow-hidden rounded-md border group-focus-within/text:block">
        <RichTextToolbar editor={editor} />
      </div>
      <div className="relative">
        {isEmpty && (
          <p aria-hidden className="pointer-events-none absolute top-1.5 left-1 text-sm text-muted-foreground">
            Write the {name}…
          </p>
        )}
        <EditorContent editor={editor} />
      </div>
      <DeleteIconButton
        label={`Remove the ${name}`}
        title="Remove"
        className="absolute top-1 right-1 size-7 opacity-0 group-focus-within/text:opacity-60 group-hover/text:opacity-60 hover:opacity-100 focus-visible:opacity-100"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onRemove}
      />
    </section>
  );
}
