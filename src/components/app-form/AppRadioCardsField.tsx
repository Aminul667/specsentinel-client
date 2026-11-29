"use client";

import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { type RadioCardOption, RadioCards } from "./RadioCards";

type AppRadioCardsFieldProps = {
  name: string;
  label: string;
  options: RadioCardOption[];
  className?: string;
};

/** Radio cards (`RadioCards`) connected to the surrounding AppForm by `name`. */
export function AppRadioCardsField({ name, label, options, className }: AppRadioCardsFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const groupId = useId();
  const errorId = fieldState.error ? `${groupId}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label id={`${groupId}-label`}>{label}</Label>
      <RadioCards
        aria-labelledby={`${groupId}-label`}
        aria-describedby={errorId}
        aria-invalid={fieldState.error ? true : undefined}
        value={typeof field.value === "string" ? field.value : ""}
        onValueChange={field.onChange}
        options={options}
        className={className}
      />
      {fieldState.error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
