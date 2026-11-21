"use client";

import { LoaderCircle, Plus, X } from "lucide-react";
import { useId, useState } from "react";

import type { SpecColumn } from "@/api/generated/models";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

const MAX_VALUES = 30;
const MAX_LENGTH = 40;

type StatusValuesDialogProps = {
  column: SpecColumn;
  onClose: () => void;
  /** Saves the column as a status column with these values. */
  onSave: (options: string[]) => Promise<unknown>;
};

/**
 * Turn a column into a status column, or change its values: the fixed list a cell can
 * pick from, e.g. Draft, To check, Done. Opens with the column's current values.
 */
export function StatusValuesDialog({ column, onClose, onSave }: StatusValuesDialogProps) {
  const isStatus = column.type === "status";
  const [values, setValues] = useState<string[]>(column.options);
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputId = useId();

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
    if (values.length === 0) {
      setProblem("Add at least one value.");
      return;
    }
    setSaving(true);
    try {
      await onSave(values);
      onClose();
    } catch (error) {
      setProblem(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      title={isStatus ? `Status values of ${column.name}` : `Make ${column.name} a status column`}
      description="Each cell in this column picks one of these values. Values already in cells are kept; any that aren't in the list are marked."
      open
      onOpenChange={(open) => !open && !saving && onClose()}
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={inputId}>Add a value</Label>
          <div className="flex gap-2">
            <Input
              id={inputId}
              value={draft}
              maxLength={MAX_LENGTH}
              placeholder="e.g. Draft"
              autoFocus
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
          <ul className="flex flex-wrap gap-1.5" aria-label="Status values">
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

        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving && <LoaderCircle className="animate-spin" aria-hidden />}
            {isStatus ? "Save values" : "Make it a status column"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
        </div>
      </div>
    </FormDialog>
  );
}
