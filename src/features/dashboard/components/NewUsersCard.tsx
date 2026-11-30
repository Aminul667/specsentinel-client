"use client";

import { ArrowRight, UserPlus } from "lucide-react";
import Link from "next/link";

import { useAdminListUsers } from "@/api/generated/endpoints/admin/admin";
import { EmptyState } from "@/components/shared/EmptyState";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** The newest accounts (admins who manage users). */
export function NewUsersCard() {
  const users = useAdminListUsers({ limit: 5, sortBy: "createdAt", sortOrder: "desc" });

  return (
    <DashboardCard
      title="New users"
      action={
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/users">
            All users
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      }
    >
      {users.isPending ? (
        <CardSkeleton rows={4} height="h-9" label="Loading new users" />
      ) : users.isError ? (
        <CardLoadError error={users.error} what="new users" />
      ) : users.data.data.length === 0 ? (
        <EmptyState icon={UserPlus} title="No users yet" text="New accounts show up here." />
      ) : (
        <ul className="grid gap-2">
          {users.data.data.map((user) => (
            <li key={user.id} className="flex items-center gap-2.5">
              <UserAvatar user={user} size="sm" />
              <div className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDate(user.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
