"use client";

import { ArrowRight, FileCheck2, FileClock, FilePen, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";

import type { SpecVersionRead, SpecVersionStatus } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { ProgrammingActions } from "@/features/programming/components/ProgrammersPanel";
import { ReviewStateLine, useReview } from "@/features/reviews/useReview";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VERSION_STATUSES } from "../labels";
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

// The icon in the status-coloured square at the start of the header
const STATUS_ICON: Record<SpecVersionStatus, typeof FileCheck2> = {
  draft: FilePen,
  in_review: FileClock,
  changes_requested: FilePen,
  approved: FileCheck2,
};

/**
 * The top of a version's page, in one card: a status-coloured icon, its version and status, its
 * name, when it was created and updated, where it stands in review; the actions on the right; then
 * its statistics.
 */
export function VersionHeader({ version, openThreads, setup, editHref }: VersionHeaderProps) {
  const review = useReview({ specId: version.spec.id, version, ready: setup === null });
  const StatusIcon = STATUS_ICON[version.status];
  // One main button: continuing setup or a review action if there is one, otherwise Export
  const exportIsMain = !setup?.href && !review.actions;

  return (
    <section
      aria-labelledby="version-title"
      className="relative grid gap-5 overflow-clip rounded-2xl border bg-card p-4 shadow-sm sm:p-6"
    >
      {/* A soft wash of the brand colour in the top corner */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
          <span
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-2xl sm:size-16",
              VERSION_STATUSES[version.status].className,
            )}
            aria-hidden
          >
            <StatusIcon className="size-7 sm:size-8" />
          </span>
          <div className="grid min-w-0 gap-1.5 border-l pl-4 sm:pl-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Version {version.number}
              </span>
              <SpecStatusBadge status={version.status} />
            </div>
            <h2 id="version-title" className="font-mono text-2xl font-semibold tracking-tight break-all sm:text-3xl">
              {version.label}
            </h2>
            <p className="text-sm text-muted-foreground">
              Created {formatDateTime(version.createdAt)}
              {version.createdBy ? ` by ${version.createdBy}` : ""}
              <span aria-hidden> • </span>
              Updated {formatDateTime(version.updatedAt)}
            </p>
            {/* Where it stands: setup still to finish, or its review */}
            <div className="mt-1">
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
          </div>
        </div>

        <div role="group" aria-label="Actions" className="flex max-w-xl flex-wrap justify-end gap-2">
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
          {version.status === "approved" && <ProgrammingActions version={version} />}
          {version.permissions.includes("export") && (
            <ExportButton specId={version.spec.id} version={version} primary={exportIsMain} />
          )}
        </div>
      </div>

      <div className="relative border-t pt-5">
        <VersionStats version={version} openThreads={openThreads} />
      </div>
    </section>
  );
}
