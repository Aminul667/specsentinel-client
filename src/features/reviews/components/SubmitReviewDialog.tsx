"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useReviewsListReviewers, useReviewsSubmitForReview } from "@/api/generated/endpoints/reviews/reviews";
import type { SpecVersionRead } from "@/api/generated/models";
import { ReviewsSubmitForReviewBody } from "@/api/generated/zod/reviews/reviews.zod";
import { AppCheckboxCardsField, AppForm, AppSubmitButton, AppTextareaField } from "@/components/app-form";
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
  trigger: React.ReactNode;
};

/** Submit a version for review: pick reviewers (they're emailed) and an optional change note. */
export function SubmitReviewDialog({ specId, version, defaultReviewerIds = [], trigger }: SubmitReviewDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title={`Submit ${version.label} for review`}
      description="Pick who reviews it. Any one of them can approve it or request changes; it's read-only until then."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      {open && (
        <SubmitReviewForm
          specId={specId}
          version={version}
          defaultReviewerIds={defaultReviewerIds}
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
  onDone,
}: Omit<SubmitReviewDialogProps, "trigger"> & { defaultReviewerIds: string[]; onDone: () => void }) {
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
  if (candidates.data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nobody else can review this specification yet. Share it (or its study or project) with someone as a reviewer
        first: you can&apos;t review your own work.
      </p>
    );
  }

  const available = new Set(candidates.data.map((candidate) => candidate.userId));
  return (
    <AppForm
      schema={ReviewsSubmitForReviewBody}
      defaultValues={{ reviewerIds: defaultReviewerIds.filter((id) => available.has(id)), changeNote: "" }}
      onSubmit={async (values) => {
        await submit.mutateAsync({ specId, number: version.number, data: values });
        await refresh();
        toast.success(`${version.label} sent for review`);
        onDone();
      }}
    >
      <AppCheckboxCardsField
        name="reviewerIds"
        label="Reviewers"
        options={candidates.data.map((candidate) => ({
          value: candidate.userId,
          label: candidate.name,
          description: `${candidate.email} · ${MEMBER_ROLES[candidate.role]}`,
        }))}
      />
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
