import { z } from "zod";

import type { OutputDatasetOutput, SourceDatasetOutput } from "@/api/generated/models";
import { SpecsCreateVersionBody, SpecsUpdateSourcesBody } from "@/api/generated/zod/specs/specs.zod";
import type { ComboboxOption } from "@/components/app-form";

/** Same rules as the API (app/modules/specs/content.py), with messages for the forms. */
const DATASET_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
export const VARIABLE_NAME = /^[A-Z][A-Z0-9_]*$/;
export const DATASET_NAME_HINT = "Letters, digits, dots, hyphens and underscores; no spaces or file extension.";
export const VARIABLE_NAME_HINT = "Starts with a letter; then letters, digits or underscores.";

const datasetName = z.string().trim().min(1).max(64).regex(DATASET_NAME, DATASET_NAME_HINT);

// --- Step 1: output dataset ---------------------------------------------------------------

export const outputSchema = SpecsCreateVersionBody.extend({
  datasetName,
  datasetLabel: z.string().trim().max(200).optional(),
  datasetFormat: z.string().trim().min(1, "Choose or type a format.").max(40),
  sortKeys: z.array(z.string().regex(VARIABLE_NAME, VARIABLE_NAME_HINT)).max(20),
});
export type OutputValues = z.input<typeof outputSchema>;

export function outputToForm(output: OutputDatasetOutput | null | undefined): OutputValues {
  if (!output) return { datasetName: "", datasetLabel: "", datasetFormat: "CSV", sortKeys: [] };
  return {
    datasetName: output.datasetName,
    datasetLabel: output.datasetLabel ?? "",
    datasetFormat: output.datasetFormat,
    sortKeys: output.sortKeys,
  };
}

// --- Step 2: source datasets ----------------------------------------------------------------

const sourceSchema = SpecsUpdateSourcesBody.shape.sources.element.extend({
  name: datasetName,
  model: z.string().trim().max(50).optional(),
  description: z.string().trim().max(5000).optional(),
});

export const sourcesSchema = z.object({
  sources: z
    .array(sourceSchema)
    .min(1, "Add at least one source dataset.")
    .max(50)
    .superRefine((sources, context) => {
      const seen = new Set<string>();
      sources.forEach((source, index) => {
        const key = source.name.toLowerCase();
        if (key && seen.has(key)) {
          context.addIssue({ code: "custom", path: [index, "name"], message: "This source is already listed." });
        }
        seen.add(key);
      });
    }),
});
export type SourcesValues = z.input<typeof sourcesSchema>;

export const EMPTY_SOURCE = { name: "", model: "", description: "" };

export function sourcesToForm(sources: SourceDatasetOutput[]): SourcesValues {
  // A first empty row, so step 2 opens ready to type
  if (sources.length === 0) return { sources: [EMPTY_SOURCE] };
  return {
    sources: sources.map((source) => ({
      name: source.name,
      model: source.model ?? "",
      description: source.description ?? "",
    })),
  };
}

// --- Suggestions ----------------------------------------------------------------------------

/** Common output formats; any other text is allowed too. */
export const DATASET_FORMATS: ComboboxOption[] = [
  { value: "CSV", label: "Comma-separated values, the usual NONMEM input" },
  { value: "XPT", label: "SAS transport file" },
  { value: "SAS7BDAT", label: "SAS dataset" },
  { value: "TXT", label: "Text, space or tab separated" },
];

/** Data models a source dataset can follow; any other text (e.g. "Raw") is allowed too. */
export const SOURCE_MODELS: ComboboxOption[] = [
  { value: "SDTM", label: "Study Data Tabulation Model" },
  { value: "ADaM", label: "Analysis Data Model" },
];

const GROUP_MODEL: Record<string, string> = { "SDTM domains": "SDTM", "ADaM datasets": "ADaM" };

/** The model of a suggested source dataset name (PC → SDTM, ADPC → ADaM). */
export function modelOfSuggestion(option: ComboboxOption): string | undefined {
  return option.group ? GROUP_MODEL[option.group] : undefined;
}

/** Common source dataset names (SDTM domains and ADaM datasets); any other name is allowed too. */
export const SOURCE_DATASETS: ComboboxOption[] = [
  { value: "DM", label: "Demographics", group: "SDTM domains" },
  { value: "EX", label: "Exposure", group: "SDTM domains" },
  { value: "EC", label: "Exposure as collected", group: "SDTM domains" },
  { value: "PC", label: "Pharmacokinetic concentrations", group: "SDTM domains" },
  { value: "PP", label: "Pharmacokinetic parameters", group: "SDTM domains" },
  { value: "LB", label: "Laboratory test results", group: "SDTM domains" },
  { value: "VS", label: "Vital signs", group: "SDTM domains" },
  { value: "EG", label: "ECG test results", group: "SDTM domains" },
  { value: "AE", label: "Adverse events", group: "SDTM domains" },
  { value: "CM", label: "Concomitant medications", group: "SDTM domains" },
  { value: "MH", label: "Medical history", group: "SDTM domains" },
  { value: "DS", label: "Disposition", group: "SDTM domains" },
  { value: "SV", label: "Subject visits", group: "SDTM domains" },
  { value: "SC", label: "Subject characteristics", group: "SDTM domains" },
  { value: "QS", label: "Questionnaires", group: "SDTM domains" },
  { value: "ADSL", label: "Subject-level analysis dataset", group: "ADaM datasets" },
  { value: "ADPC", label: "PK concentrations analysis dataset", group: "ADaM datasets" },
  { value: "ADPP", label: "PK parameters analysis dataset", group: "ADaM datasets" },
  { value: "ADEX", label: "Exposure analysis dataset", group: "ADaM datasets" },
  { value: "ADLB", label: "Laboratory analysis dataset", group: "ADaM datasets" },
  { value: "ADVS", label: "Vital signs analysis dataset", group: "ADaM datasets" },
  { value: "ADAE", label: "Adverse events analysis dataset", group: "ADaM datasets" },
];

// --- Step 3: specification table columns ----------------------------------------------------

/** The fixed first column: row numbers. Shown, never stored, and its name is reserved. */
export const ROW_NUMBER_COLUMN = "#";

/** Offered by "Start with common columns"; the user can edit or delete any of them. */
export const COMMON_COLUMNS = [
  { name: "Variable", required: true },
  { name: "Label", required: true },
  { name: "Type", required: true },
  { name: "Units", required: false },
  { name: "Source", required: false },
  { name: "Derivation", required: true },
  { name: "Comments", required: false },
];

/** The add/edit column form; `otherNames` are the columns it must not duplicate. */
export function columnSchema(otherNames: string[]) {
  const taken = new Set([ROW_NUMBER_COLUMN, ...otherNames].map((name) => name.trim().toLowerCase()));
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, "Give the column a name.")
      .max(60)
      .refine((name) => !taken.has(name.toLowerCase()), "There's already a column with this name."),
    required: z.enum(["mandatory", "optional"]),
  });
}
export type ColumnValues = z.input<ReturnType<typeof columnSchema>>;
