"use client";

import { CircleCheck, Send, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { useCommentsListThreads } from "@/api/generated/endpoints/comments/comments";
import { useReviewsWithdrawReview } from "@/api/generated/endpoints/reviews/reviews";
import type { SpecVersionRead } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { isOpen } from "@/features/comments/threads";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { DecisionDialog } from "./components/DecisionDialog";
import { SubmitReviewDialog } from "./components/SubmitReviewDialog";

type UseReviewProps = {
  specId: string;
  version: SpecVersionRead;
  /** Setup finished (sources, columns, rows): only then can it be submitted. */
  ready: boolean;
};

/**
 * The review buttons the signed-in user has on a version right now, for the version header:
 * submit (or submit again), approve and request changes (a picked reviewer), withdraw (the
 * submitter or an owner). Null when there's nothing to do. Where it stands shows as the status
 * badge, and who did what in the Review history tab.
 */
export function useReviewActions({ specId, version, ready }: UseReviewProps): React.ReactNode {
  const me = useMe().data;
  const withdraw = useReviewsWithdrawReview();
  const refresh = useRefreshProjectData();
  const latest = version.reviews?.at(-1);
  const canEdit = version.permissions.includes("edit");
  const openThreads = (useCommentsListThreads(specId, version.number).data ?? []).filter(isOpen).length;

  if (version.status === "in_review" && latest && !latest.outcome) {
    const mine = latest.submittedBy?.userId === me?.id;
    const picked = !mine && latest.reviewers.some((reviewer) => reviewer.userId === me?.id);
    const canWithdraw = mine || version.permissions.includes("delete");
    if (!picked && !canWithdraw) return null;
    return (
      <>
        {picked && (
          <>
            <DecisionDialog
              specId={specId}
              version={version}
              decision="approve"
              openThreads={openThreads}
              trigger={
                <Button variant="tint" className="btn-approve">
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
              trigger={
                <Button variant="tint" className="btn-request-changes">
                  Request changes
                </Button>
              }
            />
          </>
        )}
        {canWithdraw && (
          <Button
            variant="tint"
            className="btn-withdraw"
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
    );
  }

  const sentBack = version.status === "changes_requested" && latest?.outcome === "changes_requested";
  if ((sentBack || version.status === "draft") && canEdit && ready) {
    const label = sentBack ? "Submit again" : "Submit for review";
    return (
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
    );
  }
  return null;
}
