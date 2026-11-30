"use client";

import { BellOff } from "lucide-react";

import { useNotificationsListNotifications } from "@/api/generated/endpoints/notifications/notifications";
import { EmptyState } from "@/components/shared/EmptyState";
import { NotificationRow, useOpenNotification } from "@/features/notifications/components/NotificationRow";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

const SHOWN = 6;

/** Your latest notifications (the same as the bell's), each opening where it happened. */
export function RecentActivityCard() {
  const list = useNotificationsListNotifications({ show: "all" });
  const open = useOpenNotification();

  return (
    <DashboardCard title="Recent activity" description="Mentions, review requests, decisions and invitations.">
      {list.isPending ? (
        <CardSkeleton rows={3} label="Loading recent activity" />
      ) : list.isError ? (
        <CardLoadError error={list.error} what="your recent activity" />
      ) : list.data.items.length === 0 ? (
        <EmptyState icon={BellOff} title="Nothing yet" text="What happens on your specifications shows up here." />
      ) : (
        <ul className="grid divide-y overflow-hidden rounded-lg border">
          {list.data.items.slice(0, SHOWN).map((item) => (
            <li key={item.id}>
              <NotificationRow item={item} onOpen={() => void open(item)} />
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
