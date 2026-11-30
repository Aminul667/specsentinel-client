"use client";

import {
  Activity,
  CircleCheck,
  FileStack,
  FolderKanban,
  Hourglass,
  Layers,
  MailWarning,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  Users,
} from "lucide-react";

import { useAdminGetStats } from "@/api/generated/endpoints/admin/admin";
import { StatTiles } from "@/components/shared/StatTile";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** The platform in numbers (admins): users, then how much content there is (counts only). */
export function PlatformStatsCard() {
  const stats = useAdminGetStats();

  return (
    <DashboardCard title="Platform" description="Counts across everyone: admins don't see project contents.">
      {stats.isPending ? (
        <CardSkeleton rows={2} label="Loading the platform's numbers" />
      ) : stats.isError ? (
        <CardLoadError error={stats.error} what="the platform's numbers" />
      ) : (
        <>
          <StatTiles
            label="Users"
            className="lg:grid-cols-3 xl:grid-cols-6"
            stats={[
              {
                label: "Users",
                value: stats.data.users.total,
                icon: Users,
                tint: "bg-chart-1/12 text-chart-1",
                href: "/admin/users",
              },
              {
                label: "New this week",
                value: stats.data.users.newLast7Days,
                icon: UserPlus,
                tint: "bg-chart-2/15 text-chart-2",
              },
              {
                label: "Active (30 days)",
                value: stats.data.users.activeLast30Days,
                icon: Activity,
                tint: "bg-chart-3/12 text-chart-3",
              },
              {
                label: "Unverified",
                value: stats.data.users.unverified,
                icon: MailWarning,
                tint: "bg-chart-4/12 text-chart-4",
              },
              {
                label: "Blocked",
                value: stats.data.users.blocked,
                icon: ShieldOff,
                tint: "bg-chart-5/12 text-chart-5",
                href: "/admin/users?status=blocked",
              },
              {
                label: "Admins",
                value: stats.data.users.admins,
                icon: ShieldCheck,
                tint: "bg-chart-1/12 text-chart-1",
              },
            ]}
          />
          <StatTiles
            label="Content"
            className="lg:grid-cols-5"
            stats={[
              {
                label: "Projects",
                value: stats.data.content.projects,
                icon: FolderKanban,
                tint: "bg-chart-1/12 text-chart-1",
              },
              { label: "Studies", value: stats.data.content.studies, icon: Layers, tint: "bg-chart-2/15 text-chart-2" },
              {
                label: "Specifications",
                value: stats.data.content.specifications,
                icon: FileStack,
                tint: "bg-chart-3/12 text-chart-3",
              },
              {
                label: "Versions in review",
                value: stats.data.content.versionsInReview,
                icon: Hourglass,
                tint: "bg-chart-4/12 text-chart-4",
              },
              {
                label: "Approved versions",
                value: stats.data.content.versionsApproved,
                icon: CircleCheck,
                tint: "bg-chart-5/12 text-chart-5",
              },
            ]}
          />
        </>
      )}
    </DashboardCard>
  );
}
