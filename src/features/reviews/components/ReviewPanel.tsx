"use client";

import { CircleCheck, Clock, MessageSquareWarning, Send, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { useCommentsListThreads } from "@/api/generated/endpoints/comments/comments";
import { useReviewsWithdrawReview } from "@/api/generated/endpoints/reviews/reviews";
import type { ReviewRead, SpecVersionRead } from "@/api/generated/models";
import { Notice } from "@/components/shared/Notice";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { isOpen } from "@/features/comments/threads";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { CompareLink } from "@/features/specs/components/CompareLink";
import { formatDateTime } from "@/lib/format";
import { DecisionDialog } from "./DecisionDialog";
import { SubmitReviewDialog } from "./SubmitReviewDialog";

type ReviewPanelProps = {
  specId: string;
  version: SpecVersionRead;
  /** Setup finished (sources, columns, rows): only then can it be submitted. */
  ready: boolean;
};

const names = (people: { name: string }[]) => people.map((person) => person.name).join(", ");

/** Who was asked: reviewers, and anyone invited by email who hasn't accepted yet. */
export function reviewersText(review: ReviewRead) {
  const invited = review.invited ?? [];
  const parts = [
    review.reviewers.length > 0 && `Reviewers: ${names(review.reviewers)}`,
    invited.length > 0 && `Invited, not accepted yet: ${invited.join(", ")}`,
  ].filter(Boolean);
  return parts.length > 0 ? `${parts.join(" · ")}. It's read-only until one of them decides.` : "";
}

/** Where the version stands in review, and what you can do about it now. */
export function ReviewPanel({ specId, version, ready }: ReviewPanelProps) {
  const me = useMe().data;
  const withdraw = useReviewsWithdrawReview();
  const refresh = useRefreshProjectData();
  const reviews = version.reviews ?? [];
  const latest = reviews.at(-1);
  const canEdit = version.permissions.includes("edit");
  const openThreads = (useCommentsListThreads(specId, version.number).data ?? []).filter(isOpen).length;

  if (version.status === "in_review" && latest && !latest.outcome) {
    const submitter = latest.submittedBy;
    const mine = submitter?.userId === me?.id;
    const picked = !mine && latest.reviewers.some((reviewer) => reviewer.userId === me?.id);
    const canWithdraw = mine || version.permissions.includes("delete");
    const nobodyLeft = latest.reviewers.length === 0 && (latest.invited ?? []).length === 0;
    return (
      <Notice
        tone="info"
        icon={Clock}
        title={picked ? "Waiting for your review" : "In review"}
        actions={
          <>
            {picked && (
              <>
                <DecisionDialog
                  specId={specId}
                  version={version}
                  decision="approve"
                  openThreads={openThreads}
                  trigger={
                    <Button>
                      <CircleCheck aria-hidden />
                      Approve
                    </Button>
                  }
                />
                <DecisionDialog
                  specId={specId}
                  version={version}
                  decision="request_changes"
                  openThreads={openThreads}
                  trigger={<Button variant="outline">Request changes</Button>}
                />
              </>
            )}
            {canWithdraw && (
              <Button
                variant="ghost"
                disabled={withdraw.isPending}
                onClick={async () => {
                  try {
                    await withdraw.mutateAsync({ specId, number: version.number });
                    await refresh();
                    toast.success(`${version.label} withdrawn: it's a draft again`);
                  } catch (error) {
                    toast.error(getApiErrorMessage(error));
                  }
                }}
              >
                <Undo2 aria-hidden />
                Withdraw
              </Button>
            )}
          </>
        }
      >
        <p>
          Submitted {formatDateTime(latest.submittedAt)}
          {submitter ? ` by ${mine ? "you" : submitter.name}` : ""} · {reviewersText(latest)}
        </p>
        {nobodyLeft && (
          <p className="text-foreground">
            Nobody can decide it: every invitation has expired or been cancelled. Withdraw it and submit it again.
          </p>
        )}
        {latest.changeNote && <p className="whitespace-pre-line text-foreground">{latest.changeNote}</p>}
        {picked && (
          <CompareLink variant="link" className="h-auto justify-self-start p-0" specId={specId} number={version.number}>
            See what changed since v{version.number - 1}
          </CompareLink>
        )}
      </Notice>
    );
  }

  if (version.status === "approved" && latest?.outcome === "approved") {
    return (
      <Notice tone="success" icon={CircleCheck} title="Approved">
        <p>
          {latest.decidedBy ? `By ${latest.decidedBy.name}` : "Approved"}
          {latest.decidedAt ? ` on ${formatDateTime(latest.decidedAt)}` : ""}. This version can&apos;t change any more.
        </p>
        {latest.comment && <p className="whitespace-pre-line text-foreground">{latest.comment}</p>}
      </Notice>
    );
  }

  const submitButton = (label: string) =>
    canEdit && ready ? (
      <SubmitReviewDialog
        specId={specId}
        version={version}
        defaultReviewerIds={latest?.reviewers.map((reviewer) => reviewer.userId)}
        defaultInviteEmails={latest?.invited}
        trigger={
          <Button>
            <Send aria-hidden />
            {label}
          </Button>
        }
      />
    ) : undefined;

  if (version.status === "changes_requested" && latest?.outcome === "changes_requested") {
    return (
      <Notice
        tone="warning"
        icon={MessageSquareWarning}
        title={`Changes requested${latest.decidedBy ? ` by ${latest.decidedBy.name}` : ""}`}
        actions={submitButton("Submit again")}
      >
        {latest.comment && <p className="whitespace-pre-line text-foreground">{latest.comment}</p>}
        {openThreads > 0 && (
          <p className="text-foreground">
            {openThreads} open {openThreads === 1 ? "comment" : "comments"} on the table (Comments, above the
            specification).
          </p>
        )}
        <p>{canEdit ? "Make the changes, then submit it again." : "Its editors are making the changes."}</p>
      </Notice>
    );
  }

  if (version.status === "draft" && canEdit && ready) {
    return (
      <Notice tone="neutral" icon={Send} title="Ready for review?" actions={submitButton("Submit for review")}>
        <p>Send it to reviewers you pick. It&apos;s read-only while they review.</p>
      </Notice>
    );
  }
  return null;
}
