"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type MultiSelectOption = { value: string; label: string; description?: string };

type AppMultiSelectFieldProps = {
  name: string;
  label: string;
  options: MultiSelectOption[];
  /** Shown while nothing is picked. */
  placeholder?: string;
};

/**
 * Several options picked from a dropdown: the button shows who's picked; its list has a search
 * box and ticks (arrow keys move, Enter ticks, Esc closes). The value is the list of picked values.
 */
export function AppMultiSelectField({ name, label, options, placeholder = "Pick…" }: AppMultiSelectFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const picked: string[] = Array.isArray(field.value) ? (field.value as string[]) : [];
  const error = fieldState.error?.message;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const errorId = error ? `${id}-error` : undefined;

  const search = query.trim().toLowerCase();
  const shown = search
    ? options.filter(
        (option) => option.label.toLowerCase().includes(search) || option.description?.toLowerCase().includes(search),
      )
    : options;
  const pickedLabels = options.filter((option) => picked.includes(option.value)).map((option) => option.label);

  // Keep the highlighted option in view while moving with the arrow keys
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  const toggle = (value: string) =>
    field.onChange(picked.includes(value) ? picked.filter((item) => item !== value) : [...picked, value]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (shown.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + shown.length) % shown.length);
    } else if (event.key === "Enter") {
      event.preventDefault(); // tick the option, don't submit the form
      const option = shown[active];
      if (option) toggle(option.value);
    }
  };

  return (
    <div className="grid gap-2">
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setQuery("");
          setActive(0);
          if (!next) field.onBlur();
        }}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            data-invalid={error ? true : undefined}
            aria-describedby={errorId}
            className={cn(
              "flex min-h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 py-1.5 text-left text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-invalid:border-destructive",
              pickedLabels.length === 0 && "text-muted-foreground",
            )}
          >
            <span className="min-w-0 flex-1 truncate">
              {pickedLabels.length === 0 ? placeholder : pickedLabels.join(", ")}
            </span>
            {pickedLabels.length > 1 && (
              <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
                {pickedLabels.length}
              </span>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="grid w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] min-w-64 gap-1 p-1"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search"
              aria-label={`Search ${label.toLowerCase()}`}
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
              autoComplete="off"
              className="pl-8"
            />
          </div>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable
            aria-label={label}
            className="max-h-64 overflow-y-auto"
          >
            {shown.length === 0 && <li className="px-2 py-1.5 text-sm text-muted-foreground">No matches.</li>}
            {shown.map((option, index) => {
              const selected = picked.includes(option.value);
              return (
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  onClick={() => toggle(option.value)}
                  onMouseMove={() => setActive(index)}
                  className={cn(
                    "flex cursor-default items-center gap-3 rounded-md px-2 py-1.5 text-sm",
                    index === active && "bg-accent text-accent-foreground",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded-[4px] border",
                      selected && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {selected && <Check className="size-3" />}
                  </span>
                  <span className="grid min-w-0">
                    <span className="truncate font-medium">{option.label}</span>
                    {option.description && (
                      <span className="truncate text-xs text-muted-foreground">{option.description}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
