"use client";

import { Mail, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AppEmailListFieldProps = {
  name: string;
  label: string;
  /** Help text under the input. */
  description?: string;
  /** Shown under each added address, e.g. what it will get. */
  itemNote?: string;
  /**
   * Called with each new (lowercased) address before it's added. Return true when it was
   * handled another way (e.g. it belongs to someone already listed, who got ticked instead).
   */
  onAdd?: (email: string) => boolean;
};

const emailSchema = z.email();

/** Email addresses typed one at a time (Enter or Add), listed with a remove button; the value is the list. */
export function AppEmailListField({ name, label, description, itemNote, onAdd }: AppEmailListFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const inputId = useId();
  const emails: string[] = Array.isArray(field.value) ? (field.value as string[]) : [];
  const error = draftError ?? fieldState.error?.message;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  const add = () => {
    const email = draft.trim().toLowerCase();
    if (!email) return;
    if (!emailSchema.safeParse(email).success) {
      setDraftError("Enter a valid email address.");
      return;
    }
    setDraftError(null);
    setDraft("");
    if (onAdd?.(email) || emails.includes(email)) return;
    field.onChange([...emails, email]);
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="name@example.com"
          value={draft}
          aria-invalid={error ? true : undefined}
          aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setDraftError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault(); // add it, don't submit the form
              add();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={add}>
          <Plus aria-hidden />
          Add
        </Button>
      </div>
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {emails.length > 0 && (
        <ul className="grid gap-2" aria-label={label}>
          {emails.map((email) => (
            <li key={email} className="flex items-center gap-3 rounded-lg border border-primary bg-accent p-3">
              <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate text-sm font-medium">{email}</span>
                {itemNote && <span className="text-sm text-muted-foreground">{itemNote}</span>}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${email}`}
                title="Remove"
                onClick={() => field.onChange(emails.filter((item) => item !== email))}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
