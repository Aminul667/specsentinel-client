import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { ProjectView } from "@/features/projects/components/ProjectView";

export const metadata: Metadata = {
  title: "Project",
};

export default function ProjectPage() {
  // ProjectView reads the project id from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the project" />}>
      <ProjectView />
    </Suspense>
  );
}
