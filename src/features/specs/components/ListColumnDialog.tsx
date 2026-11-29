"use client";

import { LoaderCircle, Plus, X } from "lucide-react";
import { useId, useState } from "react";

import type { ListSource, SpecColumn } from "@/api/generated/models";
import { RadioCards } from "@/components/app-form/RadioCards";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { LIST_SOURCES } from "../lists";

const MAX_VALUES = 30;
const MAX_LENGTH = 40;

/** What makes a column a list: where its values come from (and its own values, or the linked column). */
export type ListSettings = { valuesFrom: ListSource; options: string[]; valuesColumn: string | null };

type ListColumnDialogProps = {
  column: SpecColumn;
  /** Every column of the table: a list can take its values from another text column. */
  columns: SpecColumn[];
  onClose: () => void;
  onSave: (settings: ListSettings) => Promise<unknown>;
};

/**
 * Turn a column into a list column, or change its list: where its values come from (its own
 * values, the source datasets or another column; codelists and people later), and its own
 * values when it has them. Opens with the column's current settings.
 */
export function ListColumnDialog({ column, columns, onClose, onSave }: ListColumnDialogProps) {
  const isList = column.type === "list";
  const [valuesFrom, setValuesFrom] = useState<ListSource>(isList ? column.valuesFrom : "own");
  const [values, setValues] = useState<string[]>(column.options);
  const linkable = columns.filter((other) => other.id !== column.id && other.type === "text");
  const [valuesColumn, setValuesColumn] = useState<string>(column.valuesColumn ?? linkable[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const sourceLabelId = useId();
  const inputId = useId();
  const columnLabelId = useId();

  const options = LIST_SOURCES.map((source) => ({
    value: source.id,
    label: source.label,
    description: source.description,
    soon: source.soon,
    disabledReason:
      source.id === "column" && linkable.length === 0 ? "No other text column to take values from yet." : undefined,
  }));

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    if (values.some((existing) => existing.toLowerCase() === value.toLowerCase())) {
      setProblem(`${value} is already in the list.`);
    } else if (values.length >= MAX_VALUES) {
      setProblem(`Up to ${MAX_VALUES} values.`);
    } else {
      setValues([...values, value]);
      setDraft("");
      setProblem(null);
    }
  };

  const save = async () => {
    if (valuesFrom === "own" && values.length === 0) {
      setProblem("Add at least one value.");
      return;
    }
    if (valuesFrom === "column" && !valuesColumn) {
      setProblem("Pick the column to take values from.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        valuesFrom,
        options: valuesFrom === "own" ? values : [],
        valuesColumn: valuesFrom === "column" ? valuesColumn : null,
      });
      onClose();
    } catch (error) {
      setProblem(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      title={isList ? `List of ${column.name}` : `Make ${column.name} a list column`}
      description="Each cell picks from the list. Values already in cells are kept; any that aren't in the list are marked."
      open
      onOpenChange={(open) => !open && !saving && onClose()}
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label id={sourceLabelId}>Values from</Label>
          <RadioCards
            aria-labelledby={sourceLabelId}
            value={valuesFrom}
            onValueChange={(next) => {
              setValuesFrom(next as ListSource);
              setProblem(null);
            }}
            options={options}
          />
        </div>

        {valuesFrom === "column" && linkable.length > 0 && (
          <div className="grid gap-2">
            <Label id={columnLabelId}>Column</Label>
            <Select value={valuesColumn} onValueChange={setValuesColumn}>
              <SelectTrigger aria-labelledby={columnLabelId} className="w-full sm:w-64">
                <SelectValue placeholder="Pick a column" />
              </SelectTrigger>
              <SelectContent>
                {linkable.map((other) => (
                  <SelectItem key={other.id} value={other.id}>
                    {other.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {valuesFrom === "own" && (
          <>
            <div className="grid gap-2">
              <Label htmlFor={inputId}>Add a value</Label>
              <div className="flex gap-2">
                <Input
                  id={inputId}
                  value={draft}
                  maxLength={MAX_LENGTH}
                  placeholder="e.g. Draft"
                  autoComplete="off"
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setProblem(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      add();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>
                  <Plus aria-hidden />
                  Add
                </Button>
              </div>
            </div>

            {values.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="List values">
                {values.map((value) => (
                  <li
                    key={value}
                    className="inline-flex items-center gap-0.5 rounded-md border bg-muted/50 py-0.5 pr-0.5 pl-2 text-sm"
                  >
                    {value}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      onClick={() => setValues(values.filter((other) => other !== value))}
                      aria-label={`Remove ${value}`}
                      title="Remove"
                    >
                      <X aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No values yet. Add the ones a cell can choose from.</p>
            )}
          </>
        )}

        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving && <LoaderCircle className="animate-spin" aria-hidden />}
            {isList ? "Save list" : "Make it a list column"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
        </div>
      </div>
    </FormDialog>
  );
}
