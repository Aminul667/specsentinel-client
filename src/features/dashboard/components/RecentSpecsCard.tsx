"use client";

import { FileStack } from "lucide-react";
import Link from "next/link";

import { useSpecsRecentSpecs } from "@/api/generated/endpoints/specs/specs";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { SpecRow } from "@/features/projects/components/StudyView";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** How many recent specifications the dashboard asks for (QuickLinksCard reads the same list). */
export const RECENT_SPECS = { limit: 8 };

/** The latest specifications you work on or review, across all projects. */
export function RecentSpecsCard() {
  const recent = useSpecsRecentSpecs(RECENT_SPECS);

  return (
    <DashboardCard
      title="Recent specifications"
      description="The latest specifications you work on or review, across all projects."
    >
      {recent.isPending ? (
        <CardSkeleton rows={3} height="h-16" label="Loading recent specifications" />
      ) : recent.isError ? (
        <CardLoadError error={recent.error} what="your recent specifications" />
      ) : recent.data.length === 0 ? (
        <EmptyState
          icon={FileStack}
          title="No specifications yet"
          text="Specifications live in a study, inside a project. Open a project to add a study, then create its specifications."
          action={
            <Button asChild variant="outline">
              <Link href="/projects">Go to projects</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid divide-y rounded-lg border">
          {recent.data.map((spec) => (
            <li key={spec.id}>
              <SpecRow spec={spec} showStudy />
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
