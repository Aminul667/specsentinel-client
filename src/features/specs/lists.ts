import { BookText, Columns3, Database, type LucideIcon, PenLine, Users } from "lucide-react";

import type { ListSource, SourceDatasetOutput, SpecColumn, SpecRow } from "@/api/generated/models";

/** How several values share one cell (mirrors LIST_SEPARATOR in the API): "DM, EX". */
export const LIST_SEPARATOR = ", ";

/** What a list column's cells pick from: its values, and whether a cell takes several. */
export type ListChoices = { values: string[]; multiple: boolean };

type ListContent = { sources: SourceDatasetOutput[]; rows: SpecRow[] };

/**
 * The values a list column offers: its own (one per cell), the source datasets, or the values
 * in its linked column, each once, in order (several per cell). Null for other columns.
 */
export function listChoices(column: SpecColumn, content: ListContent): ListChoices | null {
  if (column.type !== "list") return null;
  switch (column.valuesFrom) {
    case "sources":
      return { values: content.sources.map((source) => source.name), multiple: true };
    case "column": {
      const linked = column.valuesColumn;
      const values = content.rows.map((row) => (linked ? (row.values[linked] ?? "").trim() : ""));
      return { values: [...new Set(values.filter(Boolean))], multiple: true };
    }
    default:
      return { values: column.options, multiple: false };
  }
}

/** A cell's values: "DM, EX" is DM and EX when the cell takes several. */
export function cellValues(value: string, multiple: boolean): string[] {
  if (!multiple) return value ? [value] : [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The cell after ticking or unticking a value, in the list's order (values not in it last). */
export function toggleValue(value: string, picked: string, choices: ListChoices): string {
  const current = cellValues(value, true);
  const next = current.includes(picked) ? current.filter((v) => v !== picked) : [...current, picked];
  const listed = choices.values.filter((v) => next.includes(v));
  const others = next.filter((v) => !choices.values.includes(v));
  return [...listed, ...others].join(LIST_SEPARATOR);
}

/** Where a list's values can come from, in the dialog's order; `soon` ones aren't available yet. */
export const LIST_SOURCES: {
  id: ListSource | "codelist" | "people";
  label: string;
  description: string;
  icon: LucideIcon;
  soon?: true;
}[] = [
  {
    id: "own",
    label: "Your own values",
    description: "A fixed list you set here, e.g. Draft, To check, Done. One per cell.",
    icon: PenLine,
  },
  {
    id: "sources",
    label: "Source datasets",
    description: "The datasets of step 2; follows them as they change. Several per cell.",
    icon: Database,
  },
  {
    id: "column",
    label: "Another column",
    description: "The values in a text column of this table, e.g. Variable. Several per cell.",
    icon: Columns3,
  },
  { id: "codelist", label: "A codelist", description: "Values from a codelist.", icon: BookText, soon: true },
  {
    id: "people",
    label: "People",
    description: "People with access, e.g. the programmer of a variable.",
    icon: Users,
    soon: true,
  },
];
