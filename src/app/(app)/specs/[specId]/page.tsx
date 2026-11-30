import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { SpecRedirect } from "@/features/specs/components/SpecRedirect";

export const metadata: Metadata = {
  title: "Specification",
};

export default function SpecPage() {
  // Opens the latest version; SpecRedirect reads the id from the URL (useParams), in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Opening the specification" />}>
      <SpecRedirect />
    </Suspense>
  );
}
