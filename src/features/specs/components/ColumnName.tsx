"use client";

import { useState } from "react";

import type { SpecColumn } from "@/api/generated/models";

type ColumnNameProps = {
  column: SpecColumn;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  /** Saves the name; resolves to an error message to show, or null when done. */
  onRename: (name: string) => Promise<string | null>;
};

/** A column's name in its header: click to rename in place (Enter saves, Esc cancels). */
export function ColumnName({ column, editing, onEdit, onDone, onRename }: ColumnNameProps) {
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        title="Rename"
        className="block w-full truncate rounded-sm text-left font-medium outline-none hover:underline hover:decoration-dotted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {column.name}
      </button>
    );
  }

  const save = async (value: string) => {
    const problem = await onRename(value);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    onDone();
  };

  return (
    <div className="grid gap-1">
      <input
        autoFocus
        defaultValue={column.name}
        maxLength={60}
        aria-label="Column name"
        aria-invalid={error ? true : undefined}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void save(event.currentTarget.value);
          } else if (event.key === "Escape") {
            event.preventDefault();
            setError(null);
            onDone();
          }
        }}
        onBlur={(event) => void save(event.currentTarget.value)}
        className="h-7 w-full rounded-md border border-input bg-background px-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
      />
      {error && (
        <span role="alert" className="text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
