"use client";

import { useId } from "react";
import { useFormContext, useFormState } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AppInputFieldProps = Omit<React.ComponentProps<typeof Input>, "name"> & {
  name: string;
  label: string;
  /** Help text shown under the input. */
  description?: string;
  /** e.g. "sm:sr-only" to show the label only on small screens (repeated rows). */
  labelClassName?: string;
  /**
   * Content shown inside the input on the right (e.g. a show-password button).
   * Receives the input's id so it can reference it (aria-controls).
   */
  endSlot?: (inputId: string) => React.ReactNode;
};

/** Text input connected to the surrounding AppForm by `name`. */
export function AppInputField({
  name,
  label,
  description,
  endSlot,
  labelClassName,
  id,
  className,
  ...inputProps
}: AppInputFieldProps) {
  const { register, getFieldState } = useFormContext();
  const formState = useFormState({ name });
  const error = getFieldState(name, formState).error?.message;

  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  const input = (
    <Input
      id={inputId}
      aria-invalid={error ? true : undefined}
      aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
      className={cn(endSlot && "pr-10", className)}
      {...inputProps}
      {...register(name)}
    />
  );

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId} className={labelClassName}>
        {label}
      </Label>
      {endSlot ? (
        <div className="relative">
          {input}
          <div className="absolute inset-y-0 right-0 flex items-center pr-1">{endSlot(inputId)}</div>
        </div>
      ) : (
        input
      )}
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
