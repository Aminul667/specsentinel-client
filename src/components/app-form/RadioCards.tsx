"use client";

import { useId } from "react";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { choiceCardClass } from "./choiceCard";

export type RadioCardOption = {
  value: string;
  label: string;
  description?: string;
  /** Shown but not selectable, with the reason. */
  disabledReason?: string;
  /** Shown but not selectable, marked "Soon". */
  soon?: boolean;
};

type RadioCardsProps = Omit<React.ComponentProps<typeof RadioGroup>, "children" | "onValueChange"> & {
  value: string;
  onValueChange: (value: string) => void;
  options: RadioCardOption[];
};

/** A choice between a few options shown as selectable cards (keyboard: arrow keys). */
export function RadioCards({ value, onValueChange, options, className, ...props }: RadioCardsProps) {
  const groupId = useId();
  return (
    <RadioGroup value={value} onValueChange={onValueChange} className={cn("grid gap-2", className)} {...props}>
      {options.map((option) => {
        const optionId = `${groupId}-${option.value}`;
        const disabled = Boolean(option.disabledReason) || Boolean(option.soon);
        return (
          <label key={option.value} htmlFor={optionId} className={choiceCardClass(disabled)}>
            <RadioGroupItem id={optionId} value={option.value} disabled={disabled} className="mt-0.5" />
            <span className="grid gap-0.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                {option.label}
                {option.soon && (
                  <span className="rounded-md bg-secondary px-1.5 py-px text-xs font-medium text-secondary-foreground">
                    Soon
                  </span>
                )}
              </span>
              {(option.disabledReason ?? option.description) && (
                <span className="text-sm text-muted-foreground">{option.disabledReason ?? option.description}</span>
              )}
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
