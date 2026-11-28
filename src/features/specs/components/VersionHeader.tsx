"use client";

import { ArrowRight, FileCheck2, FileClock, FilePen, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";

import type { SpecVersionRead, SpecVersionStatus } from "@/api/generated/models";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { Button } from "@/components/ui/button";
import { ProgrammingActions } from "@/features/programming/components/ProgrammersPanel";
import { useReviewActions } from "@/features/reviews/useReviewActions";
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
 * name and when it was created and updated (and what setup still needs); the actions top right, on
 * one line where there's room; then its statistics. Who reviewed it is in the Review history tab.
 */
export function VersionHeader({ version, openThreads, setup, editHref }: VersionHeaderProps) {
  const reviewActions = useReviewActions({ specId: version.spec.id, version, ready: setup === null });
  const StatusIcon = STATUS_ICON[version.status];
  // One main button: continuing setup or a review action if there is one, otherwise Export
  const exportIsMain = !setup?.href && !reviewActions;

  return (
    <section
      aria-labelledby="version-title"
      className="relative grid gap-3 overflow-clip rounded-2xl border bg-card p-3 shadow-sm sm:p-4"
    >
      {/* A soft wash of the brand colour in the top corner */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative grid items-start gap-x-6 gap-y-3 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-xl sm:size-12",
              VERSION_STATUSES[version.status].className,
            )}
            aria-hidden
          >
            <StatusIcon className="size-5 sm:size-6" />
          </span>
          <div className="grid min-w-0 gap-1 border-l pl-3 sm:pl-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Version {version.number}
              </span>
              <SpecStatusBadge status={version.status} />
            </div>
            <h2 id="version-title" className="font-mono text-xl font-semibold tracking-tight break-all sm:text-2xl">
              {version.label}
            </h2>
            <p className="text-sm text-muted-foreground">
              Created {formatDateTime(version.createdAt)}
              {version.createdBy ? ` by ${version.createdBy}` : ""}
              <span aria-hidden> • </span>
              Updated {formatDateTime(version.updatedAt)}
            </p>
            {setup && (
              <p role="status" className="mt-1 flex items-start gap-2 text-sm">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <span>
                  <span className="font-medium">Setup isn&apos;t finished:</span> {setup.message}
                </span>
              </p>
            )}
          </div>
        </div>

        <div role="group" aria-label="Actions" className="flex flex-wrap gap-2 xl:flex-nowrap xl:justify-end">
          {setup?.href && (
            <Button asChild>
              <Link href={setup.href}>
                Continue setup
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          )}
          {reviewActions}
          {editHref && (
            <Button variant="outline" className={ACTION_TINTS.edit} asChild>
              <Link href={editHref}>
                <Pencil aria-hidden />
                Edit
              </Link>
            </Button>
          )}
          <CompareLink
            variant="outline"
            className={ACTION_TINTS.compare}
            specId={version.spec.id}
            number={version.number}
          />
          {version.status === "approved" && <ProgrammingActions version={version} />}
          {version.permissions.includes("export") && (
            <ExportButton specId={version.spec.id} version={version} primary={exportIsMain} />
          )}
        </div>
      </div>

      <div className="relative border-t pt-3">
        <VersionStats version={version} openThreads={openThreads} />
      </div>
    </section>
  );
}
