import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { SpecView } from "@/features/specs/components/SpecView";

export const metadata: Metadata = {
  title: "Specification",
};

export default function SpecPage() {
  // SpecView reads the specification id from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the specification" />}>
      <SpecView />
    </Suspense>
  );
}
