"use client";

import { ArrowRight, Pencil, TriangleAlert, UserRound } from "lucide-react";
import Link from "next/link";

import type { SpecVersionRead } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProgrammingActions } from "@/features/programming/components/ProgrammersPanel";
import { ReviewStateLine, useReview } from "@/features/reviews/useReview";
import { formatDateTime } from "@/lib/format";
import { SpecStatusBadge } from "./Badges";
import { CompareLink } from "./CompareLink";
import { ExportButton } from "./ExportMenu";
import { VersionStats } from "./VersionStats";

type VersionHeaderProps = {
  version: SpecVersionRead;
  openThreads: number;
  /** Setup isn't finished: what's missing, and where to continue (for editors). */
  setup: { message: string; href: string | null } | null;
  /** Where "Edit" goes (editors, once setup is finished). */
  editHref: string | null;
};

/**
 * The top of a version's page, in one card: its title and status; on the left who created it
 * and where it stands in review, then its statistics; on the right everything you can do with
 * it (compare, export, edit, review, your workspace, assign programmers).
 */
export function VersionHeader({ version, openThreads, setup, editHref }: VersionHeaderProps) {
  const review = useReview({ specId: version.spec.id, version, ready: setup === null });

  return (
    <section aria-labelledby="version-title" className="grid gap-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="version-title" className="font-mono text-2xl font-semibold tracking-tight break-words">
          {version.label}
        </h2>
        <SpecStatusBadge status={version.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
        <div className="grid content-start gap-3">
          {/* Its history: created, then where it stands in review (and setup, while unfinished) */}
          <div className="grid gap-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-start gap-2.5">
              <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="grid gap-0.5 text-sm">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Created by</p>{" "}
                <p className="font-medium">
                  {version.createdBy ?? "Someone"} on {formatDateTime(version.createdAt)}
                </p>
              </div>
            </div>
            <Separator />
            {setup ? (
              <div role="status" className="flex items-start gap-2.5">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <div className="grid gap-0.5 text-sm">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Setup isn&apos;t finished
                  </p>{" "}
                  <p className="font-medium">{setup.message}</p>
                </div>
              </div>
            ) : (
              <ReviewStateLine state={review.state} />
            )}
          </div>
          <VersionStats version={version} openThreads={openThreads} />
        </div>

        {/* What you can do with it */}
        <div
          role="group"
          aria-label="Actions"
          className="flex flex-wrap content-start gap-2 rounded-lg border p-3 lg:[&>*]:flex-1"
        >
          {setup?.href && (
            <Button asChild>
              <Link href={setup.href}>
                Continue setup
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          )}
          {review.actions}
          {editHref && (
            <Button variant="outline" asChild>
              <Link href={editHref}>
                <Pencil aria-hidden />
                Edit
              </Link>
            </Button>
          )}
          <CompareLink variant="outline" specId={version.spec.id} number={version.number} />
          {version.permissions.includes("export") && <ExportButton specId={version.spec.id} version={version} />}
          {version.status === "approved" && <ProgrammingActions version={version} />}
        </div>
      </div>
    </section>
  );
}
