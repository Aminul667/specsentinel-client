"use client";

import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VARIABLE_NAME, VARIABLE_NAME_HINT } from "../content";

/**
 * An ordered list of variable names (the dataset's sort order): type a name and press
 * Enter or "Add"; move keys left/right to change the order; remove with ×.
 */
export function SortKeysField({ name, label, description }: { name: string; label: string; description: string }) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const keys: string[] = Array.isArray(field.value) ? (field.value as string[]) : [];
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const inputId = useId();
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const error = problem ?? fieldState.error?.message ?? firstItemError(fieldState.error);

  const add = () => {
    const key = draft.trim().toUpperCase();
    if (!key) return;
    if (!VARIABLE_NAME.test(key) || key.length > 32) return setProblem(`${key}: ${VARIABLE_NAME_HINT}`);
    if (keys.includes(key)) return setProblem(`${key} is already a sort key.`);
    if (keys.length >= 20) return setProblem("Up to 20 sort keys.");
    field.onChange([...keys, key]);
    setDraft("");
    setProblem(null);
  };

  const move = (from: number, to: number) => {
    const next = [...keys];
    const [key] = next.splice(from, 1);
    if (key === undefined) return;
    next.splice(to, 0, key);
    field.onChange(next);
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      {keys.length > 0 && (
        <ol className="flex flex-wrap items-center gap-1.5" aria-label="Sort order">
          {keys.map((key, index) => (
            <li
              key={key}
              className="inline-flex items-center gap-0.5 rounded-md border bg-muted/50 py-0.5 pr-0.5 pl-2 text-sm"
            >
              <span className="mr-1 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
              <span className="font-mono font-medium">{key}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                onClick={() => move(index, index - 1)}
                disabled={index === 0}
                aria-label={`Move ${key} earlier`}
                title="Move earlier"
              >
                <ArrowLeft aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                onClick={() => move(index, index + 1)}
                disabled={index === keys.length - 1}
                aria-label={`Move ${key} later`}
                title="Move later"
              >
                <ArrowRight aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                onClick={() => field.onChange(keys.filter((_, i) => i !== index))}
                aria-label={`Remove ${key}`}
                title="Remove"
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
      )}
      <div className="flex gap-2">
        <Input
          id={inputId}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setProblem(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault(); // add the key, don't submit the form
              add();
            }
          }}
          onBlur={field.onBlur}
          placeholder={keys.length ? "Add another variable" : "e.g. ID"}
          autoComplete="off"
          className="max-w-56 font-mono uppercase placeholder:normal-case"
          aria-invalid={error ? true : undefined}
          aria-describedby={[descriptionId, error ? errorId : null].filter(Boolean).join(" ")}
        />
        <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>
          <Plus aria-hidden />
          Add
        </Button>
      </div>
      <p id={descriptionId} className="text-sm text-muted-foreground">
        {description}
      </p>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Errors on single keys come back as an array (from the API: "sortKeys => 1"). */
function firstItemError(error: unknown): string | undefined {
  if (!Array.isArray(error)) return undefined;
  const first = (error as ({ message?: string } | undefined)[]).find(Boolean);
  return first?.message;
}
