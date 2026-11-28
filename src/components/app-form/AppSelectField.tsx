"use client";

import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";

import { IconSelect, type IconSelectOption } from "@/components/shared/IconSelect";
import { Label } from "@/components/ui/label";

type AppSelectFieldProps<T extends string> = {
  name: string;
  label: string;
  options: IconSelectOption<T>[];
  description?: string;
};

/** A dropdown connected to AppForm by `name`: options with an icon, a label and a description. */
export function AppSelectField<T extends string>({ name, label, options, description }: AppSelectFieldProps<T>) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = fieldState.error ? `${id}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <IconSelect
        id={id}
        options={options}
        value={typeof field.value === "string" ? (field.value as T) : undefined}
        onValueChange={field.onChange}
        aria-invalid={fieldState.error ? true : undefined}
        aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
      />
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {fieldState.error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
