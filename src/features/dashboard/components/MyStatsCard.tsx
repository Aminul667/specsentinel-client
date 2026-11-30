"use client";

import { AtSign, CircleCheck, Code, FilePen, FolderKanban, Hourglass, ListChecks, RotateCcw } from "lucide-react";

import { useDashboardGetSummary } from "@/api/generated/endpoints/dashboard/dashboard";
import { StatTiles } from "@/components/shared/StatTile";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** Your numbers: projects, specifications by where they stand, and what's waiting for you. */
export function MyStatsCard() {
  const summary = useDashboardGetSummary();

  return (
    <DashboardCard title="Your work" description="Everything you can see, across all projects.">
      {summary.isPending ? (
        <CardSkeleton rows={2} label="Loading your numbers" />
      ) : summary.isError ? (
        <CardLoadError error={summary.error} what="your numbers" />
      ) : (
        <StatTiles
          label="Your work"
          stats={[
            {
              label: "Projects",
              value: summary.data.projects,
              icon: FolderKanban,
              tint: "bg-chart-1/12 text-chart-1",
              href: "/projects",
            },
            {
              label: "Drafts",
              value: summary.data.specifications.draft + summary.data.specifications.notStarted,
              icon: FilePen,
              tint: "bg-chart-2/15 text-chart-2",
            },
            {
              label: "Changes requested",
              value: summary.data.specifications.changesRequested,
              icon: RotateCcw,
              tint: "bg-chart-4/12 text-chart-4",
            },
            {
              label: "In review",
              value: summary.data.specifications.inReview,
              icon: Hourglass,
              tint: "bg-chart-3/12 text-chart-3",
            },
            {
              label: "Approved",
              value: summary.data.specifications.approved,
              icon: CircleCheck,
              tint: "bg-chart-5/12 text-chart-5",
            },
            {
              label: "Reviews for you",
              value: summary.data.reviewsWaiting,
              icon: ListChecks,
              tint: "bg-chart-1/12 text-chart-1",
            },
            {
              label: "Open mentions",
              value: summary.data.openMentions,
              icon: AtSign,
              tint: "bg-chart-4/12 text-chart-4",
            },
            {
              label: "Versions you program",
              value: summary.data.programming,
              icon: Code,
              tint: "bg-chart-3/12 text-chart-3",
            },
          ]}
        />
      )}
    </DashboardCard>
  );
}
