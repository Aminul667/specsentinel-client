import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { StudyView } from "@/features/projects/components/StudyView";

export const metadata: Metadata = {
  title: "Study",
};

export default function StudyPage() {
  // StudyView reads the study id from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the study" />}>
      <StudyView />
    </Suspense>
  );
}
