import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { InvitationView } from "@/features/sharing/components/InvitationView";

export const metadata: Metadata = {
  title: "Invitation",
};

export default function InvitationPage() {
  // InvitationView reads the invitation token from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the invitation" />}>
      <InvitationView />
    </Suspense>
  );
}
