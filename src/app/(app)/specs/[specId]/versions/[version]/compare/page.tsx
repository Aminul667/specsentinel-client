import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { CompareView } from "@/features/specs/components/CompareView";

export const metadata: Metadata = {
  title: "Compare versions",
};

export default function ComparePage() {
  // Reads the specification, version and ?base= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Comparing the versions" />}>
      <CompareView />
    </Suspense>
  );
}
