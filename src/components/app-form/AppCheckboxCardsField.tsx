"use client";

import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { choiceCardClass } from "./choiceCard";

export type CheckboxCardOption = { value: string; label: string; description?: string };

type AppCheckboxCardsFieldProps = {
  name: string;
  label: string;
  options: CheckboxCardOption[];
  className?: string;
};

/** Several options picked at once, shown as cards; the value is the list of picked values. */
export function AppCheckboxCardsField({ name, label, options, className }: AppCheckboxCardsFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const groupId = useId();
  const errorId = fieldState.error ? `${groupId}-error` : undefined;
  const picked: string[] = Array.isArray(field.value) ? (field.value as string[]) : [];

  const toggle = (value: string, checked: boolean) =>
    field.onChange(checked ? [...picked, value] : picked.filter((item) => item !== value));

  return (
    <div className="grid gap-2">
      <Label id={`${groupId}-label`}>{label}</Label>
      <div
        role="group"
        aria-labelledby={`${groupId}-label`}
        aria-describedby={errorId}
        className={cn("grid gap-2", className)}
      >
        {options.map((option) => {
          const optionId = `${groupId}-${option.value}`;
          return (
            <label key={option.value} htmlFor={optionId} className={choiceCardClass()}>
              <Checkbox
                id={optionId}
                checked={picked.includes(option.value)}
                onCheckedChange={(checked) => toggle(option.value, checked === true)}
                aria-invalid={fieldState.error ? true : undefined}
                className="mt-0.5"
              />
              <span className="grid gap-0.5">
                <span className="text-sm font-medium">{option.label}</span>
                {option.description && <span className="text-sm text-muted-foreground">{option.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {fieldState.error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
