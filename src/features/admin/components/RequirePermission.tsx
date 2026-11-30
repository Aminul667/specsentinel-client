"use client";

import { Lock } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";

/**
 * Shows an admin page only to someone with the platform `permission`; anyone else is told it's
 * not for them. Only what's shown: the API refuses their requests anyway.
 */
export function RequirePermission({ permission, children }: { permission: string; children: React.ReactNode }) {
  const me = useMe();
  if (me.isPending) return <PageSkeleton label="Loading" />;
  if (!me.data?.permissions.includes(permission)) {
    return (
      <EmptyState
        icon={Lock}
        title="This page is for administrators"
        text="Your account can't open it. Ask a super admin if you need access."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to the dashboard</Link>
          </Button>
        }
      />
    );
  }
  return children;
}
