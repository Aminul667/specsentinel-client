"use client";

import type { SpecColumn } from "@/api/generated/models";
import { AppForm, AppInputField, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { ApiError } from "@/lib/api/fetcher";
import { columnSchema, type ColumnValues } from "../content";

type ColumnDialogProps = {
  /** The column to edit, or null to add one. */
  column: SpecColumn | null;
  /** Names it must not duplicate. */
  otherNames: string[];
  onClose: () => void;
  onSubmit: (values: { name: string; required: "mandatory" | "optional" }) => Promise<void>;
};

/** Add or edit one column of the specification table: its name and whether it's mandatory. */
export function ColumnDialog({ column, otherNames, onClose, onSubmit }: ColumnDialogProps) {
  const defaultValues: ColumnValues = {
    name: column?.name ?? "",
    required: column ? (column.required ? "mandatory" : "optional") : "mandatory",
  };

  return (
    <FormDialog
      title={column ? `Edit column ${column.name}` : "Add column"}
      description={
        column
          ? "Rename it or change whether it's mandatory. Anything filled in under it stays."
          : "It's added at the end of the table; you can move it afterwards."
      }
      open
      onOpenChange={(open) => !open && onClose()}
    >
      <AppForm
        schema={columnSchema(otherNames)}
        defaultValues={defaultValues}
        onSubmit={async (values) => {
          try {
            await onSubmit(values);
          } catch (error) {
            throw toNameError(error);
          }
        }}
      >
        <AppInputField name="name" label="Column name" placeholder="Derivation" autoComplete="off" autoFocus />
        <AppRadioCardsField
          name="required"
          label="For the specification"
          options={[
            { value: "mandatory", label: "Mandatory", description: "Every variable must have a value here." },
            { value: "optional", label: "Optional", description: "Filled in only where it applies." },
          ]}
        />
        <AppSubmitButton className="justify-self-start">{column ? "Save column" : "Add column"}</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/** The API reports a column's name as "columns => 2 => name"; the dialog has one "name" field. */
function toNameError(error: unknown) {
  if (error instanceof ApiError) {
    for (const source of error.errorSources) {
      if (/^columns => \d+ => name$/.test(source.path) || source.path === "columns") source.path = "name";
    }
  }
  return error;
}
