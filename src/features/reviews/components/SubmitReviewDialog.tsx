"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";

import { useReviewsListReviewers, useReviewsSubmitForReview } from "@/api/generated/endpoints/reviews/reviews";
import type { ReviewerCandidate, SpecVersionRead } from "@/api/generated/models";
import { ReviewsSubmitForReviewBody } from "@/api/generated/zod/reviews/reviews.zod";
import {
  AppCheckboxCardsField,
  AppEmailListField,
  AppForm,
  AppSubmitButton,
  AppTextareaField,
} from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { MEMBER_ROLES } from "@/features/specs/labels";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

type SubmitReviewDialogProps = {
  specId: string;
  version: Pick<SpecVersionRead, "number" | "label">;
  /** Picked to start with, e.g. the last review's reviewers when resubmitting. */
  defaultReviewerIds?: string[];
  /** Invited before and not accepted yet: invited again (a new link) unless removed. */
  defaultInviteEmails?: string[];
  trigger: React.ReactNode;
};

// Someone to review it: picked, or invited by email
const SubmitSchema = ReviewsSubmitForReviewBody.refine(
  (values) => (values.reviewerIds?.length ?? 0) + (values.inviteEmails?.length ?? 0) > 0,
  { message: "Pick a reviewer, or invite one by email.", path: ["inviteEmails"] },
);

/**
 * Submit a version for review: pick reviewers and/or invite them by email (they're all emailed),
 * with an optional change note.
 */
export function SubmitReviewDialog({
  specId,
  version,
  defaultReviewerIds = [],
  defaultInviteEmails = [],
  trigger,
}: SubmitReviewDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title={`Submit ${version.label} for review`}
      description="Pick who reviews it, or invite someone by email. Any one of them can approve it or request changes; it's read-only until then."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      {open && (
        <SubmitReviewForm
          specId={specId}
          version={version}
          defaultReviewerIds={defaultReviewerIds}
          defaultInviteEmails={defaultInviteEmails}
          onDone={() => setOpen(false)}
        />
      )}
    </FormDialog>
  );
}

function SubmitReviewForm({
  specId,
  version,
  defaultReviewerIds,
  defaultInviteEmails,
  onDone,
}: Omit<SubmitReviewDialogProps, "trigger"> & {
  defaultReviewerIds: string[];
  defaultInviteEmails: string[];
  onDone: () => void;
}) {
  const candidates = useReviewsListReviewers(specId);
  const submit = useReviewsSubmitForReview();
  const refresh = useRefreshProjectData();

  if (candidates.isPending) {
    return (
      <div className="grid gap-2" aria-busy="true" aria-label="Loading who can review">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }
  if (candidates.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {getApiErrorMessage(candidates.error)}
      </p>
    );
  }
  const available = new Set(candidates.data.map((candidate) => candidate.userId));
  return (
    <AppForm
      schema={SubmitSchema}
      defaultValues={{
        reviewerIds: defaultReviewerIds.filter((id) => available.has(id)),
        inviteEmails: defaultInviteEmails,
        changeNote: "",
      }}
      onSubmit={async (values) => {
        await submit.mutateAsync({ specId, number: version.number, data: values });
        await refresh();
        toast.success(`${version.label} sent for review`);
        onDone();
      }}
    >
      <ReviewerFields candidates={candidates.data} />
      <AppTextareaField
        name="changeNote"
        label="Change note (optional)"
        placeholder="What changed, e.g. Adds WT; fixes the EVID derivation for dosing records"
        rows={3}
      />
      <AppSubmitButton className="justify-self-start">
        <Send aria-hidden />
        Submit for review
      </AppSubmitButton>
    </AppForm>
  );
}

/** Who can review already (ticked), and addresses to invite as reviewers. */
function ReviewerFields({ candidates }: { candidates: ReviewerCandidate[] }) {
  const { getValues, setValue } = useFormContext<{ reviewerIds?: string[] }>();
  return (
    <>
      {candidates.length > 0 ? (
        <AppCheckboxCardsField
          name="reviewerIds"
          label="Reviewers"
          options={candidates.map((candidate) => ({
            value: candidate.userId,
            label: candidate.name,
            description: `${candidate.email} · ${MEMBER_ROLES[candidate.role]}`,
          }))}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Nobody else can review this specification yet (you can&apos;t review your own work). Invite someone below.
        </p>
      )}
      <AppEmailListField
        name="inviteEmails"
        label="Invite reviewers by email"
        description="Anyone, with or without an account. They get Reviewer access to this specification only, and join the review when they accept."
        itemNote="Invited as a reviewer"
        onAdd={(email) => {
          // Someone who already can review: tick them instead of inviting
          const known = candidates.find((candidate) => candidate.email.toLowerCase() === email);
          if (!known) return false;
          const picked = getValues("reviewerIds") ?? [];
          if (!picked.includes(known.userId)) {
            setValue("reviewerIds", [...picked, known.userId], { shouldDirty: true, shouldValidate: true });
          }
          return true;
        }}
      />
    </>
  );
}
