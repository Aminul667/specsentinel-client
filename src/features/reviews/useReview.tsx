"use client";

import { CircleCheck, Clock, MessageSquareWarning, Send, Undo2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { useCommentsListThreads } from "@/api/generated/endpoints/comments/comments";
import { useReviewsWithdrawReview } from "@/api/generated/endpoints/reviews/reviews";
import type { ReviewRead, SpecVersionRead } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { isOpen } from "@/features/comments/threads";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DecisionDialog } from "./components/DecisionDialog";
import { SubmitReviewDialog } from "./components/SubmitReviewDialog";

type Tone = "neutral" | "info" | "warning" | "success";

/** Where a version stands in review, as a heading ("Approved by") and its line ("Ben on …"). */
export type ReviewState = {
  tone: Tone;
  icon: LucideIcon;
  label: string;
  value: string;
  /** More lines under it: reviewers, the decision's comment, what to do next. */
  details?: React.ReactNode;
};

const names = (people: { name: string }[]) => people.map((person) => person.name).join(", ");
const byOn = (who: { name: string } | null, when: string | null) =>
  [who?.name ?? "Someone", when && `on ${formatDateTime(when)}`].filter(Boolean).join(" ");

/** Who was asked: reviewers, and anyone invited by email who hasn't accepted yet. */
function reviewersText(review: ReviewRead) {
  const invited = review.invited ?? [];
  const parts = [
    review.reviewers.length > 0 && `Reviewers: ${names(review.reviewers)}`,
    invited.length > 0 && `Invited, not accepted yet: ${invited.join(", ")}`,
  ].filter(Boolean);
  return parts.length > 0 ? `${parts.join(" · ")}. It's read-only until one of them decides.` : "";
}

type UseReviewProps = {
  specId: string;
  version: SpecVersionRead;
  /** Setup finished (sources, columns, rows): only then can it be submitted. */
  ready: boolean;
};

/**
 * Where the version stands in review (`state`, for the header's left box) and what the
 * signed-in user can do about it now (`actions`: submit, approve, request changes, withdraw).
 */
export function useReview({ specId, version, ready }: UseReviewProps): {
  state: ReviewState;
  actions: React.ReactNode;
} {
  const me = useMe().data;
  const withdraw = useReviewsWithdrawReview();
  const refresh = useRefreshProjectData();
  const reviews = version.reviews ?? [];
  const latest = reviews.at(-1);
  const canEdit = version.permissions.includes("edit");
  const openThreads = (useCommentsListThreads(specId, version.number).data ?? []).filter(isOpen).length;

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
    ) : null;

  if (version.status === "in_review" && latest && !latest.outcome) {
    const submitter = latest.submittedBy;
    const mine = submitter?.userId === me?.id;
    const picked = !mine && latest.reviewers.some((reviewer) => reviewer.userId === me?.id);
    const canWithdraw = mine || version.permissions.includes("delete");
    const nobodyLeft = latest.reviewers.length === 0 && (latest.invited ?? []).length === 0;
    return {
      state: {
        tone: "info",
        icon: Clock,
        label: picked ? "Waiting for your review" : "In review",
        value: `Submitted by ${mine ? "you" : (submitter?.name ?? "someone")} on ${formatDateTime(latest.submittedAt)}`,
        details: (
          <>
            <p>{reviewersText(latest)}</p>
            {nobodyLeft && (
              <p className="text-foreground">
                Nobody can decide it: every invitation has expired or been cancelled. Withdraw it and submit it again.
              </p>
            )}
            {latest.changeNote && <p className="whitespace-pre-line text-foreground">{latest.changeNote}</p>}
          </>
        ),
      },
      actions: (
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
              variant="outline"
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
      ),
    };
  }

  if (version.status === "approved" && latest?.outcome === "approved") {
    return {
      state: {
        tone: "success",
        icon: CircleCheck,
        label: "Approved by",
        value: byOn(latest.decidedBy, latest.decidedAt),
        details: latest.comment && <p className="whitespace-pre-line text-foreground">{latest.comment}</p>,
      },
      actions: null,
    };
  }

  if (version.status === "changes_requested" && latest?.outcome === "changes_requested") {
    return {
      state: {
        tone: "warning",
        icon: MessageSquareWarning,
        label: "Changes requested by",
        value: byOn(latest.decidedBy, latest.decidedAt),
        details: (
          <>
            {latest.comment && <p className="whitespace-pre-line text-foreground">{latest.comment}</p>}
            {openThreads > 0 && (
              <p className="text-foreground">
                {openThreads} open {openThreads === 1 ? "comment" : "comments"} on the table (Comments, in the
                Specification tab).
              </p>
            )}
            <p>{canEdit ? "Make the changes, then submit it again." : "Its editors are making the changes."}</p>
          </>
        ),
      },
      actions: submitButton("Submit again"),
    };
  }

  const canSubmit = version.status === "draft" && canEdit && ready;
  return {
    state: {
      tone: "neutral",
      icon: Send,
      label: canSubmit ? "Ready for review?" : "Review",
      value: "Not submitted yet",
      details: canSubmit && <p>Send it to reviewers you pick. It&apos;s read-only while they review.</p>,
    },
    actions: canSubmit ? submitButton("Submit for review") : null,
  };
}

const TONE_ICON: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  info: "text-info",
  warning: "text-warning",
  success: "text-success",
};

/** A review state as the header shows it: its icon, heading, line and any details. */
export function ReviewStateLine({ state }: { state: ReviewState }) {
  const Icon = state.icon;
  return (
    <div role="status" className="flex items-start gap-2.5">
      <Icon className={cn("mt-0.5 size-4 shrink-0", TONE_ICON[state.tone])} aria-hidden />
      <div className="grid min-w-0 gap-0.5 text-sm">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{state.label}</p>{" "}
        <p className="font-medium">{state.value}</p>
        {state.details && <div className="grid gap-1 text-muted-foreground">{state.details}</div>}
      </div>
    </div>
  );
}
