"use client";

import { ArrowRight, FilePen, FolderPlus } from "lucide-react";
import Link from "next/link";

import { useSpecsRecentSpecs } from "@/api/generated/endpoints/specs/specs";
import type { SpecSummary } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { CreateProjectDialog } from "@/features/projects/components/ProjectFormDialog";
import { quickLinksFor } from "../quickLinks";
import { DashboardCard } from "./DashboardCard";
import { RECENT_SPECS } from "./RecentSpecsCard";

const LINK = "w-full justify-start";

/** The latest specification you can still work on (no version yet, a draft or sent back), if any. */
export function specToContinue(specs: readonly SpecSummary[]): SpecSummary | undefined {
  return specs.find(
    (spec) =>
      spec.permissions.includes("edit") &&
      (spec.currentStatus === null || spec.currentStatus === "draft" || spec.currentStatus === "changes_requested"),
  );
}

/** Shortcuts: a new project, the specification to continue, and the links your role has. */
export function QuickLinksCard() {
  const permissions = useMe().data?.permissions ?? [];
  // The same list as Recent specifications (one request)
  const recent = useSpecsRecentSpecs(RECENT_SPECS);
  const toContinue = specToContinue(recent.data ?? []);

  return (
    <DashboardCard title="Quick links">
      <div className="grid gap-1">
        <CreateProjectDialog
          trigger={
            <Button variant="ghost" className={LINK}>
              <FolderPlus aria-hidden />
              New project
            </Button>
          }
        />
        {toContinue && (
          <Button asChild variant="ghost" className={LINK}>
            {/* Opens its latest version, or its setup while that isn't finished */}
            <Link href={`/specs/${toContinue.id}`}>
              <FilePen aria-hidden />
              <span className="truncate">
                Continue <span className="font-mono">{toContinue.versionLabel}</span>
              </span>
            </Link>
          </Button>
        )}
        {quickLinksFor(permissions).map(({ label, href, icon: Icon }) => (
          <Button key={href} asChild variant="ghost" className={LINK}>
            <Link href={href}>
              <Icon aria-hidden />
              {label}
              <ArrowRight className="ml-auto text-muted-foreground" aria-hidden />
            </Link>
          </Button>
        ))}
      </div>
    </DashboardCard>
  );
}
