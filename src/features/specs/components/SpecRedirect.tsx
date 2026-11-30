"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSpecsGetSpec } from "@/api/generated/endpoints/specs/specs";
import { LoadError } from "@/components/shared/LoadError";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { latestPath } from "../versionLinks";

/** /specs/[specId] has no page of its own: it opens the latest version (or its setup). */
export function SpecRedirect() {
  const { specId } = useParams<{ specId: string }>();
  const router = useRouter();
  const spec = useSpecsGetSpec(specId);
  const target = spec.data ? latestPath(spec.data) : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (spec.isError) {
    return (
      <LoadError
        error={spec.error}
        thing="specification"
        backHref="/projects"
        backLabel="Back to projects"
        onRetry={() => void spec.refetch()}
      />
    );
  }
  return <PageSkeleton label="Opening the specification" />;
}
