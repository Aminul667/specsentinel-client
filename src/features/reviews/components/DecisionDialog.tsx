"use client";

import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useReviewsDecideReview } from "@/api/generated/endpoints/reviews/reviews";
import type { Decision, SpecVersionRead } from "@/api/generated/models";
import { ReviewsDecideReviewBody } from "@/api/generated/zod/reviews/reviews.zod";
import { AppForm, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Notice } from "@/components/shared/Notice";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";

// Requesting changes says what to change: here, or in open comments on the table (the API checks it too)
const decisionForm = (openThreads: number) =>
  ReviewsDecideReviewBody.refine(
    (values) => values.decision !== "request_changes" || openThreads > 0 || Boolean(values.comment?.trim()),
    { path: ["comment"], message: "Say what needs to change, here or in comments on the table." },
  );

const openComments = (count: number) => `${count} open ${count === 1 ? "comment" : "comments"}`;

const COPY: Record<Decision, { title: string; description: string; comment: string; button: string; done: string }> = {
  approve: {
    title: "Approve",
    description: "Approving freezes this version for good; a new version can then start from it.",
    comment: "Comment (optional)",
    button: "Approve",
    done: "approved",
  },
  request_changes: {
    title: "Request changes to",
    description: "The version becomes editable again so it can be fixed and submitted again.",
    comment: "What needs to change",
    button: "Request changes",
    done: "sent back for changes",
  },
};

type DecisionDialogProps = {
  specId: string;
  version: Pick<SpecVersionRead, "number" | "label">;
  decision: Decision;
  /** Unresolved comment threads on the table: a warning when approving, enough when requesting changes. */
  openThreads: number;
  trigger: React.ReactNode;
};

/** A reviewer's decision on a version in review, with a comment. */
export function DecisionDialog({ specId, version, decision, openThreads, trigger }: DecisionDialogProps) {
  const [open, setOpen] = useState(false);
  const decide = useReviewsDecideReview();
  const refresh = useRefreshProjectData();
  const copy = COPY[decision];

  return (
    <FormDialog
      title={`${copy.title} ${version.label}`}
      description={copy.description}
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={decisionForm(openThreads)}
        defaultValues={{ decision, comment: "" }}
        onSubmit={async (values) => {
          await decide.mutateAsync({ specId, number: version.number, data: values });
          await refresh();
          toast.success(`${version.label} ${copy.done}`);
          setOpen(false);
        }}
      >
        {openThreads > 0 &&
          (decision === "approve" ? (
            <Notice tone="warning" icon={TriangleAlert} title={`${openComments(openThreads)} on the table`}>
              <p>You can approve anyway; they stay on this version as they are.</p>
            </Notice>
          ) : (
            <p className="text-sm text-muted-foreground">
              The {openComments(openThreads)} on the table go back with it, so a comment here is optional.
            </p>
          ))}
        <AppTextareaField
          name="comment"
          label={decision === "request_changes" && openThreads > 0 ? "Anything else (optional)" : copy.comment}
          rows={4}
        />
        <AppSubmitButton className="justify-self-start">
          {decision === "approve" && openThreads > 0 ? "Approve anyway" : copy.button}
        </AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
