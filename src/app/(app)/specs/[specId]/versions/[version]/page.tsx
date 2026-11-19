import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { VersionView } from "@/features/specs/components/VersionPages";

export const metadata: Metadata = {
  title: "Specification version",
};

export default function VersionPage() {
  // Reads the specification id and version from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the version" />}>
      <VersionView />
    </Suspense>
  );
}
