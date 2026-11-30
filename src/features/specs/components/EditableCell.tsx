"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import type { SpecColumn } from "@/api/generated/models";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { MAX_TEXT_CELL_LENGTH } from "../content";
import { cellValues, type ListChoices, toggleValue } from "../lists";
import { RichTextEditor } from "./RichTextEditor";
import { CellValue } from "./specTableLayout";

/** Where to go after saving a cell: down (Enter), to the next or previous cell (Tab), or stay. */
export type CellMove = "down" | "forward" | "back" | null;

type EditableCellProps = {
  id: string;
  column: SpecColumn;
  /** A list column's values (`listChoices`); null for other columns. */
  choices: ListChoices | null;
  /** 1-based, for labels. */
  rowNumber: number;
  value: string;
  active: boolean;
  /** Whether it's the cell keyboard focus enters the table at. */
  tabStop: boolean;
  /** The value being edited, or null when not editing. */
  draft: string | null;
  style?: React.CSSProperties;
  className?: string;
  onStartEditing: () => void;
  onFocus: () => void;
  /** Keys while not editing (moving around, starting to type). */
  onKeyDown: (event: React.KeyboardEvent) => void;
  onPaste: (event: React.ClipboardEvent) => void;
  onSave: (value: string, move: CellMove) => void;
  onCancel: () => void;
  /** Rich text: continue in the large editor. */
  onExpand: (draft: string) => void;
  /** Shown in the cell's corner, e.g. its comments. */
  marker?: React.ReactNode;
};

/**
 * One cell of the specification table: shows its value, and edits it in place with the
 * editor of its column's type (text area, rich-text editor, or the list to pick from).
 */
export function EditableCell({
  id,
  column,
  choices,
  rowNumber,
  value,
  active,
  tabStop,
  draft,
  style,
  className,
  onStartEditing,
  onFocus,
  onKeyDown,
  onPaste,
  onSave,
  onCancel,
  onExpand,
  marker,
}: EditableCellProps) {
  const editing = draft !== null;
  const label = `${column.name}, row ${rowNumber}`;

  return (
    <td
      id={id}
      role="gridcell"
      tabIndex={active || tabStop ? 0 : -1}
      aria-label={`${label}${value ? "" : ", empty"}`}
      style={style}
      onClick={() => !editing && onStartEditing()}
      onFocus={onFocus}
      onKeyDown={(event) => !editing && onKeyDown(event)}
      onPaste={(event) => !editing && onPaste(event)}
      className={cn(
        "h-10 bg-card px-3 py-2 align-top outline-none",
        choices ? "cursor-default" : "cursor-text",
        className,
        active && !editing && "ring-2 ring-primary ring-inset",
      )}
    >
      <CellValue column={column} choices={choices} value={value} />
      {!editing && marker}

      {editing && choices && (
        <ListPicker value={value} choices={choices} onSave={(next) => onSave(next, null)} onCancel={onCancel} />
      )}

      {editing && column.type === "rich_text" && (
        <RichTextEditor
          value={draft}
          label={label}
          onSave={(next) => onSave(next, null)}
          onCancel={onCancel}
          onTab={(next, backwards) => onSave(next, backwards ? "back" : "forward")}
          onExpand={onExpand}
        />
      )}

      {editing && column.type === "text" && (
        <textarea
          autoFocus
          defaultValue={draft}
          maxLength={MAX_TEXT_CELL_LENGTH}
          aria-label={label}
          onFocus={(event) => {
            const end = event.currentTarget.value.length;
            event.currentTarget.setSelectionRange(end, end);
          }}
          onKeyDown={(event) => {
            const text = event.currentTarget.value;
            if (event.key === "Escape") {
              event.preventDefault();
              onCancel();
            } else if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
              // Enter saves and moves down; Shift+Enter is a new line
              event.preventDefault();
              onSave(text, "down");
            } else if (event.key === "Tab") {
              event.preventDefault();
              onSave(text, event.shiftKey ? "back" : "forward");
            }
          }}
          onBlur={(event) => onSave(event.currentTarget.value, null)}
          className="absolute top-0 left-0 z-30 field-sizing-content max-h-60 min-h-full w-[max(100%,18rem)] resize-none rounded-md border-2 border-primary bg-background px-3 py-2 text-sm shadow-lg outline-none"
        />
      )}
    </td>
  );
}

type ListPickerProps = {
  value: string;
  choices: ListChoices;
  onSave: (value: string) => void;
  onCancel: () => void;
};

/**
 * A list cell's picker, over the cell: one value (picking saves), or several (tick them; closing
 * saves). Values in the cell that aren't in the list are offered too, so they can be removed.
 */
function ListPicker({ value, choices, onSave, onCancel }: ListPickerProps) {
  const [current, setCurrent] = useState(value);
  const inCell = cellValues(current, choices.multiple);
  const offered = [
    ...choices.values,
    ...cellValues(value, choices.multiple).filter((v) => !choices.values.includes(v)),
  ];
  const close = () => (current === value ? onCancel() : onSave(current));

  return (
    <DropdownMenu open onOpenChange={(open) => !open && (choices.multiple ? close() : onCancel())}>
      <DropdownMenuTrigger asChild>
        <span className="absolute inset-0" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 min-w-48">
        {offered.length === 0 && <DropdownMenuItem disabled>Nothing to pick from yet</DropdownMenuItem>}
        {offered.map((option) => {
          const outside = !choices.values.includes(option);
          const text = (
            <>
              {option}
              {outside && <span className="text-xs text-destructive">not in the list</span>}
            </>
          );
          return choices.multiple ? (
            <DropdownMenuCheckboxItem
              key={option}
              checked={inCell.includes(option)}
              onCheckedChange={() => setCurrent(toggleValue(current, option, choices))}
              // Stays open to tick several
              onSelect={(event) => event.preventDefault()}
            >
              {text}
            </DropdownMenuCheckboxItem>
          ) : (
            <DropdownMenuItem key={option} onSelect={() => onSave(option)}>
              {text}
              {value === option && <Check className="ml-auto text-primary" aria-label="Current value" />}
            </DropdownMenuItem>
          );
        })}
        {(value || current) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onSave("")}>
              <X aria-hidden />
              Clear
            </DropdownMenuItem>
          </>
        )}
        {choices.multiple && (
          <DropdownMenuItem onSelect={close} className="justify-center font-medium text-primary">
            Done
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
