"use client";

import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useFieldArray, useFormContext, useFormState, useWatch } from "react-hook-form";

import { AppComboboxField, AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DATASET_FORMATS,
  DATASET_NAME_HINT,
  EMPTY_SOURCE,
  modelOfSuggestion,
  outputSchema,
  type OutputValues,
  SOURCE_DATASETS,
  SOURCE_MODELS,
  sourceSuggestions,
  sourcesSchema,
  type SourcesValues,
} from "../content";
import { SortKeysField } from "./SortKeysField";

type StepFooterProps = {
  /** Told when the step has changes not yet saved (to warn before leaving it). */
  onDirtyChange?: (dirty: boolean) => void;
  submitLabel: string;
  /** "Back" to the previous step, or "Cancel" out of the flow. */
  back: { href: string; label: string };
};

function StepFooter({ submitLabel, back }: StepFooterProps) {
  return (
    <div className="flex flex-wrap-reverse items-center justify-between gap-2">
      <Button variant="ghost" asChild>
        <Link href={back.href}>
          {back.label === "Back" && <ArrowLeft aria-hidden />}
          {back.label}
        </Link>
      </Button>
      <AppSubmitButton>{submitLabel}</AppSubmitButton>
    </div>
  );
}

// --- Step 1 -------------------------------------------------------------------------------

type OutputStepFormProps = StepFooterProps & {
  defaultValues: OutputValues;
  onSubmit: (values: OutputValues) => Promise<unknown>;
};

/** Step 1: the NONMEM dataset the specification produces. */
export function OutputStepForm({ defaultValues, onSubmit, onDirtyChange, ...footer }: OutputStepFormProps) {
  return (
    <AppForm
      schema={outputSchema}
      defaultValues={defaultValues}
      onSubmit={onSubmit}
      onDirtyChange={onDirtyChange}
      className="gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Output dataset</CardTitle>
          <CardDescription>The NONMEM dataset this specification produces.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <AppInputField
              name="datasetName"
              label="Dataset name"
              placeholder="bx100_1001_ppk"
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
              description={DATASET_NAME_HINT}
            />
            <AppComboboxField
              name="datasetFormat"
              label="Format"
              options={DATASET_FORMATS}
              description="Pick one or type your own."
            />
          </div>
          <AppInputField name="datasetLabel" label="Label (optional)" placeholder="Population PK analysis dataset" />
          <SortKeysField
            name="sortKeys"
            label="Sort keys (optional)"
            description="Variables the rows are sorted by, in order, e.g. ID, TIME, EVID."
          />
        </CardContent>
      </Card>
      <StepFooter {...footer} />
    </AppForm>
  );
}

// --- Step 2 -------------------------------------------------------------------------------

type SourcesStepFormProps = StepFooterProps & {
  defaultValues: SourcesValues;
  onSubmit: (values: SourcesValues) => Promise<unknown>;
};

/** Step 2: the datasets the output is built from (at least one). */
export function SourcesStepForm({ defaultValues, onSubmit, onDirtyChange, ...footer }: SourcesStepFormProps) {
  return (
    <AppForm
      schema={sourcesSchema}
      defaultValues={defaultValues}
      onSubmit={onSubmit}
      onDirtyChange={onDirtyChange}
      className="gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Source datasets</CardTitle>
          <CardDescription>
            The SDTM, ADaM or other datasets the output is built from: at least one. Names only: the data itself never
            comes into SpecSentinel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SourceRows />
        </CardContent>
      </Card>
      <StepFooter {...footer} />
    </AppForm>
  );
}

/** Text a picked suggestion may overwrite: empty, or what an earlier suggestion filled in. */
const SUGGESTED_TEXT = {
  model: new Set(SOURCE_MODELS.map((option) => option.value)),
  description: new Set(SOURCE_DATASETS.map((option) => option.label)),
};

function isReplaceable(field: keyof typeof SUGGESTED_TEXT, current: string | undefined) {
  const text = current?.trim() ?? "";
  return text === "" || SUGGESTED_TEXT[field].has(text);
}

function SourceRows() {
  const { control, getValues, setValue } = useFormContext<SourcesValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "sources" });
  const { errors } = useFormState({ control, name: "sources" });
  // Each row suggests only datasets no other row has
  const names = useWatch({ control, name: "sources" }).map((source) => source?.name);
  // An error on the whole list ("at least one", or from the API), not on one row
  const listError = errors.sources?.message ?? errors.sources?.root?.message;

  return (
    <div className="grid gap-4">
      {fields.length > 0 && (
        <ol className="grid gap-3">
          {fields.map((field, index) => (
            <li
              key={field.id}
              className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(0,2fr)_auto] sm:items-start sm:border-0 sm:p-0"
            >
              <AppComboboxField
                name={`sources.${index}.name`}
                label="Name"
                labelClassName={index > 0 ? "sm:sr-only" : undefined}
                options={sourceSuggestions(names, index)}
                placeholder="ADPC"
                className="font-mono"
                onPick={(option) => {
                  // Picking a known dataset fills in its model and description, unless the
                  // user typed their own (an earlier suggestion's text is replaced)
                  const fill = (field: "model" | "description", value: string | undefined) => {
                    const path = `sources.${index}.${field}` as const;
                    if (value && isReplaceable(field, getValues(path))) {
                      setValue(path, value, { shouldDirty: true, shouldValidate: true });
                    }
                  };
                  fill("model", modelOfSuggestion(option));
                  fill("description", option.label);
                }}
              />
              <AppComboboxField
                name={`sources.${index}.model`}
                label="Model"
                labelClassName={index > 0 ? "sm:sr-only" : undefined}
                options={SOURCE_MODELS}
                placeholder="SDTM"
              />
              <AppInputField
                name={`sources.${index}.description`}
                label="Description (optional)"
                labelClassName={index > 0 ? "sm:sr-only" : undefined}
                placeholder="PK concentrations"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(index)}
                disabled={fields.length === 1}
                aria-label={`Remove source dataset ${index + 1}`}
                title={fields.length === 1 ? "At least one source dataset is needed" : "Remove"}
                className={index === 0 ? "justify-self-end sm:mt-[1.375rem]" : "justify-self-end"}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={() => append(EMPTY_SOURCE, { shouldFocus: true })}
        className="justify-self-start"
      >
        <Plus aria-hidden />
        Add source dataset
      </Button>
      {listError && (
        <p role="alert" className="text-sm text-destructive">
          {listError}
        </p>
      )}
    </div>
  );
}
