"use client";

import { CommentsReplyToThreadBody } from "@/api/generated/zod/comments/comments.zod";
import { AppForm, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { Button } from "@/components/ui/button";

type CommentFormProps = {
  label: string;
  submitLabel: string;
  defaultBody?: string;
  placeholder?: string;
  /** Throw to show the error; the form empties after it succeeds. */
  onSubmit: (body: string) => Promise<unknown>;
  onCancel?: () => void;
};

/** One comment's text: new thread, reply or edit. */
export function CommentForm({
  label,
  submitLabel,
  defaultBody = "",
  placeholder,
  onSubmit,
  onCancel,
}: CommentFormProps) {
  return (
    <AppForm
      schema={CommentsReplyToThreadBody}
      defaultValues={{ body: defaultBody }}
      className="gap-2"
      onSubmit={async (values, form) => {
        await onSubmit(values.body);
        form.reset({ body: "" });
      }}
    >
      <AppTextareaField name="body" label={label} rows={3} placeholder={placeholder} autoFocus={Boolean(onCancel)} />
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
