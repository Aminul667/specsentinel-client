"use client";

import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { type Editor, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Underline,
} from "lucide-react";
import type { EditorView } from "@tiptap/pm/view";

import { cn } from "@/lib/utils";
import { parseRichText, RICH_TEXT_CLASS } from "../richText";

/** Shared by the inline cell editor and the expanded (modal) one, so both format the same way. */

// Only what the server accepts (app/modules/specs/rich_text.py)
const EXTENSIONS = [
  StarterKit.configure({
    blockquote: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    strike: false,
    link: false,
    trailingNode: false,
  }),
  Subscript,
  Superscript,
];

type Tool = {
  label: string;
  shortcut: string;
  icon: LucideIcon;
  isActive: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
};

const TOOLS: Tool[][] = [
  [
    {
      label: "Bold",
      shortcut: "Ctrl+B",
      icon: Bold,
      isActive: (e) => e.isActive("bold"),
      run: (e) => e.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      shortcut: "Ctrl+I",
      icon: Italic,
      isActive: (e) => e.isActive("italic"),
      run: (e) => e.chain().focus().toggleItalic().run(),
    },
    {
      label: "Underline",
      shortcut: "Ctrl+U",
      icon: Underline,
      isActive: (e) => e.isActive("underline"),
      run: (e) => e.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Code",
      shortcut: "Ctrl+E",
      icon: Code,
      isActive: (e) => e.isActive("code"),
      run: (e) => e.chain().focus().toggleCode().run(),
    },
  ],
  [
    {
      label: "Superscript",
      shortcut: "Ctrl+.",
      icon: SuperscriptIcon,
      isActive: (e) => e.isActive("superscript"),
      run: (e) => e.chain().focus().toggleSuperscript().run(),
    },
    {
      label: "Subscript",
      shortcut: "Ctrl+,",
      icon: SubscriptIcon,
      isActive: (e) => e.isActive("subscript"),
      run: (e) => e.chain().focus().toggleSubscript().run(),
    },
  ],
  [
    {
      label: "Bullet list",
      shortcut: "Ctrl+Shift+8",
      icon: List,
      isActive: (e) => e.isActive("bulletList"),
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      shortcut: "Ctrl+Shift+7",
      icon: ListOrdered,
      isActive: (e) => e.isActive("orderedList"),
      run: (e) => e.chain().focus().toggleOrderedList().run(),
    },
  ],
];
const ALL_TOOLS = TOOLS.flat();

type RichTextEditorOptions = {
  /** The starting value (JSON, plain text, or ""). */
  value: string;
  /** Accessible name, e.g. "Derivation, row 3". */
  label: string;
  /** Classes for the editable area (size, padding, scrolling). */
  className: string;
  /** Keys the editor should handle itself; return true when handled. */
  onKeyDown?: (event: KeyboardEvent, view: EditorView) => boolean;
  /** Focus at the end of the text when shown (default true). */
  autofocus?: boolean;
};

/** A Tiptap editor with SpecSentinel's rich-text formatting, focused at the end of its text. */
export function useRichTextEditor({ value, label, className, onKeyDown, autofocus = true }: RichTextEditorOptions) {
  return useEditor({
    extensions: EXTENSIONS,
    content: parseRichText(value),
    immediatelyRender: false, // rendered in the browser only
    autofocus: autofocus ? "end" : false,
    editorProps: {
      attributes: {
        class: cn(RICH_TEXT_CLASS, "outline-none", className),
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
      handleKeyDown: (view, event) => onKeyDown?.(event, view) ?? false,
    },
  });
}

/** The editor's content as a cell value: JSON, or "" when it has no text. */
export function editorValue(editor: Editor | null) {
  return editor && !editor.isEmpty ? JSON.stringify(editor.getJSON()) : "";
}

/** The formatting buttons (bold, italic… lists), with `end` on the right. */
export function RichTextToolbar({ editor, end }: { editor: Editor | null; end?: React.ReactNode }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ALL_TOOLS.map((tool) => (current ? tool.isActive(current) : false)),
  });

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap items-center gap-0.5 border-b bg-muted/60 p-1"
    >
      {TOOLS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex items-center gap-0.5">
          {groupIndex > 0 && <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />}
          {group.map((tool) => {
            const on = active?.[ALL_TOOLS.indexOf(tool)] ?? false;
            const Icon = tool.icon;
            return (
              <ToolbarButton
                key={tool.label}
                label={tool.label}
                title={`${tool.label} (${tool.shortcut})`}
                pressed={on}
                onClick={() => editor && tool.run(editor)}
              >
                <Icon className="size-4" aria-hidden />
              </ToolbarButton>
            );
          })}
        </div>
      ))}
      {end && <div className="ml-auto flex items-center gap-1">{end}</div>}
    </div>
  );
}

type ToolbarButtonProps = {
  label: string;
  title?: string;
  /** For toggles (bold…): shown highlighted and announced as pressed. */
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

/** A small icon button for the rich-text toolbar. It never takes focus from the text. */
export function ToolbarButton({ label, title, pressed, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      // Keep the text focused (and selected) while clicking the toolbar
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={title ?? label}
      className={cn(
        "flex size-7 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed && "bg-accent text-accent-foreground",
      )}
    >
      {children}
    </button>
  );
}
