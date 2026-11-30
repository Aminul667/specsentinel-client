"use client";

import type { CommentBody, PersonRead } from "@/api/generated/models";
import { CommentsReplyToThreadBody } from "@/api/generated/zod/comments/comments.zod";
import { AppForm, AppSubmitButton } from "@/components/app-form";
import { Button } from "@/components/ui/button";
import { mentionedIn } from "../mentions";
import { MentionTextareaField } from "./MentionTextareaField";

type CommentFormProps = {
  label: string;
  submitLabel: string;
  /** Who can be @mentioned. */
  people: PersonRead[];
  defaultBody?: string;
  /** Already mentioned (when editing, or the person a reply answers). */
  defaultMentions?: PersonRead[];
  placeholder?: string;
  /** Throw to show the error; the form empties after it succeeds. */
  onSubmit: (comment: CommentBody) => Promise<unknown>;
  onCancel?: () => void;
};

/** One comment's text, with @mentions: new thread, reply or edit. */
export function CommentForm({
  label,
  submitLabel,
  people,
  defaultBody = "",
  defaultMentions = [],
  placeholder,
  onSubmit,
  onCancel,
}: CommentFormProps) {
  // Everyone who may be in the text: those you can mention, and those already mentioned
  const known = [...people, ...defaultMentions.filter((m) => !people.some((p) => p.userId === m.userId))];
  return (
    <AppForm
      schema={CommentsReplyToThreadBody}
      defaultValues={{ body: defaultBody, mentionIds: defaultMentions.map((person) => person.userId) }}
      className="gap-2"
      onSubmit={async (values, form) => {
        // Only people picked whose "@Name" is still in the text
        const picked = known.filter((person) => values.mentionIds?.includes(person.userId));
        await onSubmit({ body: values.body, mentionIds: mentionedIn(values.body, picked) });
        form.reset({ body: "", mentionIds: [] });
      }}
    >
      <MentionTextareaField
        name="body"
        mentionsName="mentionIds"
        label={label}
        people={people}
        placeholder={placeholder}
        autoFocus={Boolean(onCancel)}
      />
      <div className="flex gap-2">
        <AppSubmitButton size="sm">{submitLabel}</AppSubmitButton>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </AppForm>
  );
}
