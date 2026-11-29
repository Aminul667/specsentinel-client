"use client";

import { Check, type LucideIcon } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";

import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type IconSelectOption<T extends string> = {
  value: T;
  label: string;
  /** Shown under the label in the list (not in the closed field). */
  description?: string;
  icon?: LucideIcon;
  /** Shown but not selectable, with the reason in place of the description. */
  disabledReason?: string;
  /** Shown but not selectable, marked "Soon". */
  soon?: boolean;
};

type IconSelectProps<T extends string> = {
  options: IconSelectOption<T>[];
  value: T | undefined;
  onValueChange: (value: T) => void;
  id?: string;
  /** For screen readers when there's no visible label pointing at it. */
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  placeholder?: string;
  disabled?: boolean;
  /** Small and borderless, e.g. inside a list row. */
  compact?: boolean;
  className?: string;
};

/**
 * A dropdown whose options have an icon, a label and a description. Closed, it shows the chosen
 * option's icon and label; open, every option with its description under it. Keyboard: arrows,
 * Enter, Esc, and typing a label's first letters.
 */
export function IconSelect<T extends string>({
  options,
  value,
  onValueChange,
  placeholder = "Choose…",
  disabled,
  compact,
  className,
  ...trigger
}: IconSelectProps<T>) {
  const chosen = options.find((option) => option.value === value);
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as T)} disabled={disabled}>
      <SelectTrigger
        {...trigger}
        size={compact ? "sm" : "default"}
        className={cn(
          compact ? "border-transparent bg-transparent shadow-none hover:bg-muted" : "h-9 w-full",
          className,
        )}
      >
        <SelectValue placeholder={placeholder}>{chosen && <OptionHead option={chosen} />}</SelectValue>
      </SelectTrigger>
      <SelectContent
        position="popper"
        align={compact ? "end" : "start"}
        className="w-(--radix-select-trigger-width) min-w-72"
      >
        {options.map((option) => (
          <SelectPrimitive.Item
            key={option.value}
            value={option.value}
            disabled={Boolean(option.disabledReason) || option.soon}
            className="relative flex cursor-default items-start gap-2.5 rounded-md py-2 pr-8 pl-2 outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50"
          >
            {option.icon && <option.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />}
            <span className="grid gap-0.5">
              <span className="flex items-center gap-2">
                <SelectPrimitive.ItemText>
                  <span className="text-sm font-medium">{option.label}</span>
                </SelectPrimitive.ItemText>
                {option.soon && (
                  <span className="rounded-md bg-secondary px-1.5 py-px text-xs font-medium text-secondary-foreground">
                    Soon
                  </span>
                )}
              </span>
              {(option.disabledReason ?? option.description) && (
                <span className="text-xs text-muted-foreground">{option.disabledReason ?? option.description}</span>
              )}
            </span>
            <span className="absolute top-2.5 right-2 flex size-4 items-center justify-center">
              <SelectPrimitive.ItemIndicator>
                <Check className="size-4 text-primary" aria-hidden />
              </SelectPrimitive.ItemIndicator>
            </span>
          </SelectPrimitive.Item>
        ))}
      </SelectContent>
    </Select>
  );
}

/** What the closed field shows: the icon and the label. */
function OptionHead<T extends string>({ option }: { option: IconSelectOption<T> }) {
  return (
    <span className="flex items-center gap-2">
      {option.icon && <option.icon className="size-4 text-muted-foreground" aria-hidden />}
      {option.label}
    </span>
  );
}
