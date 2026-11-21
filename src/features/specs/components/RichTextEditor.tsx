"use client";

import { EditorContent } from "@tiptap/react";
import { Maximize2 } from "lucide-react";
import { useRef } from "react";

import { editorValue, RichTextToolbar, ToolbarButton, useRichTextEditor } from "./richTextEditing";

type RichTextEditorProps = {
  /** The stored value (JSON), or "" for an empty cell. */
  value: string;
  /** Called with the new value (JSON, or "" when empty) when the edit is finished. */
  onSave: (value: string) => void;
  onCancel: () => void;
  /** Tab / Shift+Tab: save and move to the next / previous cell. */
  onTab: (value: string, backwards: boolean) => void;
  /** Continue in the large editor, with what's been typed so far. */
  onExpand: (value: string) => void;
  /** Accessible name, e.g. "Derivation, row 3". */
  label: string;
};

/**
 * The quick editor shown over a rich-text cell, for short text: a toolbar and the text.
 * Enter is a new paragraph; ⤢ continues in the large editor (RichTextDialog).
 */
export function RichTextEditor({ value, onSave, onCancel, onTab, onExpand, label }: RichTextEditorProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Finish once: a save, cancel, Tab or expand (a blur can follow any of them)
  const done = useRef(false);

  const editor = useRichTextEditor({
    value,
    label,
    className: "max-h-72 min-h-16 overflow-y-auto px-3 py-2",
    onKeyDown: (event) => {
      if (event.key === "Escape") return finish("cancel", event);
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) return finish("save", event);
      if (event.key === "Tab") return finish(event.shiftKey ? "back" : "forward", event);
      return false;
    },
  });

  function finish(how: "save" | "cancel" | "forward" | "back" | "expand", event?: KeyboardEvent) {
    event?.preventDefault();
    if (done.current) return true;
    done.current = true;
    const current = editorValue(editor);
    if (how === "cancel") onCancel();
    else if (how === "save") onSave(current);
    else if (how === "expand") onExpand(current);
    else onTab(current, how === "back");
    return true;
  }

  return (
    <div
      ref={wrapperRef}
      // Clicking anywhere outside the editor (and its toolbar) saves
      onBlur={(event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget as Node | null)) finish("save");
      }}
      className="absolute top-0 left-0 z-30 w-[max(100%,26rem)] overflow-hidden rounded-md border-2 border-primary bg-background shadow-lg"
    >
      <RichTextToolbar
        editor={editor}
        end={
          <ToolbarButton
            label="Expand to a larger editor"
            title={"Expand to a larger editor\nEsc cancels · click outside saves"}
            onClick={() => finish("expand")}
          >
            <Maximize2 className="size-4" aria-hidden />
          </ToolbarButton>
        }
      />
      <EditorContent editor={editor} />
    </div>
  );
}
