"use client";

import { useId } from "react";
import { useFormContext, useFormState } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AppInputFieldProps = Omit<React.ComponentProps<typeof Input>, "name"> & {
  name: string;
  label: string;
  /** Help text shown under the input. */
  description?: string;
};

/** Text input connected to the surrounding AppForm by `name`. */
export function AppInputField({ name, label, description, id, ...inputProps }: AppInputFieldProps) {
  const { register, getFieldState } = useFormContext();
  const formState = useFormState({ name });
  const error = getFieldState(name, formState).error?.message;

  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
        {...inputProps}
        {...register(name)}
      />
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
