import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { NewVersionView } from "@/features/specs/components/VersionPages";

export const metadata: Metadata = {
  title: "Create specification",
};

export default function NewVersionPage() {
  // Reads the specification id from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the specification" />}>
      <NewVersionView />
    </Suspense>
  );
}
