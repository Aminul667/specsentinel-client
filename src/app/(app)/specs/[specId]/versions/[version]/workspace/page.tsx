import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { WorkspaceView } from "@/features/specs/components/WorkspaceView";

export const metadata: Metadata = {
  title: "Workspace",
};

export default function WorkspacePage() {
  // Reads the specification id and version from the URL (useParams), so it renders in the browser
  return (
    <Suspense fallback={<PageSkeleton label="Loading the workspace" />}>
      <WorkspaceView />
    </Suspense>
  );
}
