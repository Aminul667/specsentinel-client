import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { AdminUsersView } from "@/features/admin/components/AdminUsersView";

export const metadata: Metadata = {
  title: "Users",
};

export default function AdminUsersPage() {
  // The list's search, filters and page are in the URL
  return (
    <Suspense fallback={<PageSkeleton label="Loading users" />}>
      <AdminUsersView />
    </Suspense>
  );
}
