"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import type { PersonRead } from "@/api/generated/models";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { matchPeople, mentionQuery } from "../mentions";

type MentionTextareaFieldProps = {
  /** The text field's name in the surrounding AppForm. */
  name: string;
  /** Where the ids of the people picked go (a string list in the form). */
  mentionsName: string;
  label: string;
  people: PersonRead[];
  placeholder?: string;
  autoFocus?: boolean;
};

/**
 * A comment's text: typing "@" lists people to mention (arrows to move, Enter or Tab to
 * pick, Esc to close); picking one writes "@Name" and adds them to `mentionsName`.
 */
export function MentionTextareaField({
  name,
  mentionsName,
  label,
  people,
  placeholder,
  autoFocus,
}: MentionTextareaFieldProps) {
  const { control } = useFormContext();
  const text = useController({ name, control });
  const mentions = useController({ name: mentionsName, control });
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const id = useId();
  const listId = `${id}-people`;
  const errorId = `${id}-error`;

  // Opened for typing (e.g. a reply starting with "@Name "): the caret goes after what's there
  useEffect(() => {
    const element = ref.current;
    if (autoFocus && element) element.setSelectionRange(element.value.length, element.value.length);
  }, [autoFocus]);

  const value = typeof text.field.value === "string" ? text.field.value : "";
  const picked: string[] = Array.isArray(mentions.field.value) ? (mentions.field.value as string[]) : [];
  const matches = query ? matchPeople(people, query.query) : [];
  const open = matches.length > 0;

  const update = (element: HTMLTextAreaElement) => {
    setQuery(mentionQuery(element.value, element.selectionStart));
    setActive(0);
  };

  const pick = (person: PersonRead) => {
    const element = ref.current;
    if (!element || !query) return;
    const caret = element.selectionStart;
    const inserted = `@${person.name} `;
    const next = value.slice(0, query.start) + inserted + value.slice(caret);
    text.field.onChange(next);
    if (!picked.includes(person.userId)) mentions.field.onChange([...picked, person.userId]);
    setQuery(null);
    const at = query.start + inserted.length;
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(at, at);
    });
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {/* The list floats in a popover (outside the panel's scrolling, so it's never cut off)
          and opens above the field when there's no room below */}
      <Popover open={open} onOpenChange={(next) => !next && setQuery(null)}>
        <PopoverAnchor asChild>
          <Textarea
            id={id}
            ref={(element) => {
              ref.current = element;
              text.field.ref(element);
            }}
            name={text.field.name}
            value={value}
            rows={3}
            placeholder={placeholder}
            autoFocus={autoFocus}
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={open ? `${listId}-${active}` : undefined}
            aria-invalid={text.fieldState.error ? true : undefined}
            aria-describedby={text.fieldState.error ? errorId : undefined}
            onChange={(event) => {
              text.field.onChange(event.target.value);
              update(event.target);
            }}
            onClick={(event) => update(event.currentTarget)}
            onBlur={() => {
              text.field.onBlur();
              setQuery(null);
            }}
            onKeyDown={(event) => {
              if (!open) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setActive((current) => (current + step + matches.length) % matches.length);
              } else if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                const person = matches[active];
                if (person) pick(person);
              } else if (event.key === "Escape") {
                event.preventDefault(); // close the list, not the panel
                event.stopPropagation();
                setQuery(null);
              }
            }}
          />
        </PopoverAnchor>
        <PopoverContent
          align="start"
          // Typing goes on in the field: the list never takes the focus
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="w-(--radix-popover-trigger-width) min-w-56 p-1"
        >
          <ul id={listId} role="listbox" aria-label="People to mention" className="grid max-h-60 overflow-y-auto">
            {matches.map((person, index) => (
              <li
                key={person.userId}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                // Before the textarea's blur closes the list
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(person);
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                  index === active && "bg-accent",
                )}
              >
                <UserAvatar user={person} size="sm" />
                <span className="grid min-w-0">
                  <span className="truncate font-medium">{person.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{person.email}</span>
                </span>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      {text.fieldState.error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {text.fieldState.error.message}
        </p>
      )}
    </div>
  );
}
