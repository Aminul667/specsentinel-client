"use client";

import { useId } from "react";
import { useFormContext, useFormState } from "react-hook-form";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type AppTextareaFieldProps = Omit<React.ComponentProps<typeof Textarea>, "name"> & {
  name: string;
  label: string;
  description?: string;
};

/** Multi-line text connected to the surrounding AppForm by `name`. */
export function AppTextareaField({ name, label, description, id, ...textareaProps }: AppTextareaFieldProps) {
  const { register, getFieldState } = useFormContext();
  const formState = useFormState({ name });
  const error = getFieldState(name, formState).error?.message;

  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = description ? `${fieldId}-description` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label htmlFor={fieldId}>{label}</Label>
      <Textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
        {...textareaProps}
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
