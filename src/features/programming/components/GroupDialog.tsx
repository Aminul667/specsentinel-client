"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useController, useFormContext } from "react-hook-form";
import { z } from "zod";

import { ProgrammingCreateMyGroupBody } from "@/api/generated/zod/programming/programming.zod";
import { AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Label } from "@/components/ui/label";
import { PRESET_COLORS, PRESET_ROWS } from "../marks";
import { ColorDot } from "./ColorDot";

const groupForm = ProgrammingCreateMyGroupBody.pick({ name: true }).extend({ color: z.string().min(1) });
type GroupValues = z.output<typeof groupForm>;

type GroupDialogProps = {
  title: string;
  description: string;
  submitLabel: string;
  /** The group's name and colour when editing one. */
  current?: GroupValues;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Throws to keep the dialog open (API errors show under the fields). */
  onSubmit: (values: GroupValues) => Promise<unknown>;
};

/** A group's name and colour: making a new group, or renaming and recolouring one. */
export function GroupDialog({
  title,
  description,
  submitLabel,
  current,
  open,
  onOpenChange,
  onSubmit,
}: GroupDialogProps) {
  return (
    <FormDialog title={title} description={description} open={open} onOpenChange={onOpenChange}>
      <AppForm
        key={open ? "open" : "closed"}
        schema={groupForm}
        defaultValues={current ?? { name: "", color: PRESET_COLORS[0] }}
        onSubmit={async (values) => {
          await onSubmit(values);
          onOpenChange(false);
        }}
      >
        <AppInputField name="name" label="Name" placeholder="e.g. Dosing" autoFocus />
        <ColorChoiceField name="color" label="Colour" />
        <AppSubmitButton>{submitLabel}</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/** The preset colours as swatches in two rows, soft and bold (arrow keys move between them). */
function ColorChoiceField({ name, label }: { name: string; label: string }) {
  const { control } = useFormContext();
  const { field } = useController({ name, control });
  const labelId = useId();
  return (
    <div className="grid gap-2">
      <Label id={labelId}>{label}</Label>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={typeof field.value === "string" ? field.value : ""}
        onValueChange={field.onChange}
        className="grid gap-2"
      >
        {PRESET_ROWS.map((row) => (
          <div key={row.label} className="flex flex-wrap items-center gap-2">
            <span className="w-10 text-xs text-muted-foreground">{row.label}</span>
            {row.colors.map((color) => (
              <RadioGroupPrimitive.Item
                key={color}
                value={color}
                aria-label={color}
                title={color}
                className="grid size-8 place-items-center rounded-md border outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:ring-2 data-[state=checked]:ring-primary data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-background"
              >
                <ColorDot color={color} className="col-start-1 row-start-1 size-6 rounded-sm" />
                <RadioGroupPrimitive.Indicator className="col-start-1 row-start-1">
                  <Check className="size-4 text-background" aria-hidden />
                </RadioGroupPrimitive.Indicator>
              </RadioGroupPrimitive.Item>
            ))}
          </div>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  );
}
