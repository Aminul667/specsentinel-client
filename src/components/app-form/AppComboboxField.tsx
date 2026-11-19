"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type ComboboxOption = {
  value: string;
  /** Shown under the value, e.g. "Pharmacokinetic concentrations". */
  label: string;
  /** Options with the same group are listed under that heading, e.g. "SDTM domains". */
  group?: string;
};

type AppComboboxFieldProps = {
  name: string;
  label: string;
  options: ComboboxOption[];
  description?: string;
  placeholder?: string;
  /** e.g. "sm:sr-only" to show the label only on small screens (repeated rows). */
  labelClassName?: string;
  /** Classes for the input, e.g. "font-mono uppercase". */
  className?: string;
  /** Called when a suggestion is picked (not for typed text), e.g. to fill a related field. */
  onPick?: (option: ComboboxOption) => void;
};

/**
 * A text input with suggestions: type anything, or pick from the list that opens below
 * (filtered as you type; arrow keys, Enter and Esc work). Connected to AppForm by `name`.
 */
export function AppComboboxField({
  name,
  label,
  options,
  description,
  placeholder,
  labelClassName,
  className,
  onPick,
}: AppComboboxFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const { onChange, onBlur } = field;
  const value = typeof field.value === "string" ? field.value : "";
  const error = fieldState.error?.message;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // True once the user types; opening the field shows every option, typing filters them
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  const inputId = useId();
  const listId = `${inputId}-list`;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  // Everything when just opened (to switch to another option) or empty; what matches once typing
  const query = value.trim().toLowerCase();
  const exactMatch = options.find((option) => option.value.toLowerCase() === query);
  const shown =
    !query || !typing
      ? options
      : options.filter(
          (option) => option.value.toLowerCase().includes(query) || option.label.toLowerCase().includes(query),
        );
  const isOpen = open && shown.length > 0;

  // Keep the highlighted option in view while moving with the arrow keys
  useEffect(() => {
    if (active < 0) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (option: ComboboxOption) => {
    onChange(option.value);
    setOpen(false);
    setActive(-1);
    setTyping(false);
    onPick?.(option);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + shown.length) % shown.length);
    } else if (event.key === "Enter" && isOpen && (active >= 0 || (typing && exactMatch))) {
      event.preventDefault(); // pick the option, don't submit the form
      const option = active >= 0 ? shown[active] : exactMatch;
      if (option) choose(option);
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId} className={labelClassName}>
        {label}
      </Label>
      <Popover open={isOpen} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="relative">
            <Input
              id={inputId}
              name={name}
              value={value}
              onChange={(event) => {
                onChange(event.target.value);
                setOpen(true);
                setActive(-1);
                setTyping(true);
              }}
              onFocus={() => {
                setOpen(true);
                setTyping(false);
              }}
              onClick={() => setOpen(true)}
              onBlur={() => {
                // Typing an option exactly ("adsl") counts as picking it: its spelling, and onPick
                if (typing && exactMatch) {
                  choose(exactMatch);
                } else {
                  setOpen(false);
                  setActive(-1);
                  setTyping(false);
                }
                onBlur();
              }}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isOpen}
              aria-controls={listId}
              aria-activedescendant={isOpen && active >= 0 ? `${listId}-${active}` : undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
              className={cn("pr-8", className)}
            />
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          // Typing stays in the input: the list never takes focus
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (event.target instanceof Node && document.getElementById(inputId)?.contains(event.target)) {
              event.preventDefault();
            }
          }}
          className="w-auto max-w-[calc(100vw-2rem)] min-w-[max(var(--radix-popover-trigger-width),16rem)] p-1"
        >
          <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto">
            {shown.map((option, index) => {
              // A group heading before the first option of each group
              const heading = option.group && option.group !== shown[index - 1]?.group ? option.group : null;
              const selected = option.value.toLowerCase() === query;
              return (
                <li key={option.value} role="presentation">
                  {heading && (
                    <div
                      role="presentation"
                      className="px-2 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase"
                    >
                      {heading}
                    </div>
                  )}
                  <div
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={selected}
                    // Keep focus in the input while clicking
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                    onMouseMove={() => setActive(index)}
                    className={cn(
                      "flex cursor-default items-center gap-3 rounded-md px-2 py-1.5 text-sm",
                      index === active && "bg-accent text-accent-foreground",
                    )}
                  >
                    <span className="w-16 shrink-0 font-mono font-medium">{option.value}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{option.label}</span>
                    <Check className={cn("size-4 shrink-0 text-primary", !selected && "invisible")} aria-hidden />
                  </div>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
