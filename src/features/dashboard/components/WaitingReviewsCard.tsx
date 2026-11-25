"use client";

import { ArrowRight, ClipboardCheck, MessageSquare } from "lucide-react";
import Link from "next/link";

import { useReviewsListWaitingReviews } from "@/api/generated/endpoints/reviews/reviews";
import type { WaitingReview } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OPEN_BADGE } from "@/features/comments/styles";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The versions waiting for your review, oldest first. Shown only when there are any (and
 * left out while loading or on an error: the rest of the dashboard doesn't depend on it).
 */
export function WaitingReviewsCard() {
  const waiting = useReviewsListWaitingReviews();
  if (!waiting.data?.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="size-5 text-muted-foreground" aria-hidden />
          Waiting for your review
          <span className="rounded-md bg-status-review px-1.5 text-sm text-status-review-foreground tabular-nums">
            {waiting.data.length}
          </span>
        </CardTitle>
        <CardDescription>You were asked to review these. Any one reviewer&apos;s decision settles it.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid divide-y rounded-lg border">
          {waiting.data.map((item) => (
            <li key={`${item.spec.id}-${item.versionNumber}`}>
              <WaitingRow item={item} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function WaitingRow({ item }: { item: WaitingReview }) {
  const href = `/specs/${item.spec.id}/versions/${item.versionNumber}`;
  return (
    <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <Link href={href} className="truncate font-mono text-sm font-medium hover:underline">
          {item.label}
        </Link>
        <p className="truncate text-sm text-muted-foreground">
          {item.spec.project.code} · study {item.spec.study.number} · submitted{" "}
          {item.submittedBy ? `by ${item.submittedBy.name} ` : ""}
          <span className="tabular-nums">{formatDateTime(item.submittedAt)}</span>
        </p>
        {item.changeNote && (
          <p className="truncate text-sm" title={item.changeNote}>
            {item.changeNote}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {item.openThreads > 0 && (
          <span
            className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs tabular-nums", OPEN_BADGE)}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            {item.openThreads} open
          </span>
        )}
        <Button asChild size="sm">
          <Link href={href}>
            Review
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}
