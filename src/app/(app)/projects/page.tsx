import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { ProjectsView } from "@/features/projects/components/ProjectsView";

export const metadata: Metadata = {
  title: "Projects",
};

export default function ProjectsPage() {
  // ProjectsView reads ?q= and ?page= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading projects" />}>
      <ProjectsView />
    </Suspense>
  );
}
