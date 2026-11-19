"use client";

import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

export type RadioCardOption = {
  value: string;
  label: string;
  description?: string;
  /** Shown but not selectable, with the reason. */
  disabledReason?: string;
};

type AppRadioCardsFieldProps = {
  name: string;
  label: string;
  options: RadioCardOption[];
  className?: string;
};

/** A choice between a few options shown as selectable cards (keyboard: arrow keys). */
export function AppRadioCardsField({ name, label, options, className }: AppRadioCardsFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const groupId = useId();
  const errorId = fieldState.error ? `${groupId}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label id={`${groupId}-label`}>{label}</Label>
      <RadioGroup
        aria-labelledby={`${groupId}-label`}
        aria-describedby={errorId}
        aria-invalid={fieldState.error ? true : undefined}
        value={typeof field.value === "string" ? field.value : ""}
        onValueChange={field.onChange}
        className={cn("grid gap-2", className)}
      >
        {options.map((option) => {
          const optionId = `${groupId}-${option.value}`;
          const disabled = Boolean(option.disabledReason);
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 transition-colors",
                "has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent",
                disabled ? "cursor-not-allowed opacity-60" : "hover:bg-muted",
              )}
            >
              <RadioGroupItem id={optionId} value={option.value} disabled={disabled} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span className="text-sm font-medium">{option.label}</span>
                {(option.disabledReason ?? option.description) && (
                  <span className="text-sm text-muted-foreground">
                    {option.disabledReason ?? option.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </RadioGroup>
      {fieldState.error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
