import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { EditVersionView } from "@/features/specs/components/VersionPages";

export const metadata: Metadata = {
  title: "Edit specification basics",
};

export default function EditVersionPage() {
  // Reads the specification id and version from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the version" />}>
      <EditVersionView />
    </Suspense>
  );
}
