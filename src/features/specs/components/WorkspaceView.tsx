"use client";

import { ArrowLeft, Briefcase, Lock } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useSpecsGetVersion } from "@/api/generated/endpoints/specs/specs";
import type { SpecVersionRead } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { Notice } from "@/components/shared/Notice";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Button } from "@/components/ui/button";
import { specCrumbs } from "../crumbs";
import { SpecStatusBadge } from "./Badges";

/** /specs/[specId]/versions/[version]/workspace: the workspace of an approved version. */
export function WorkspaceView() {
  const { specId, version } = useParams<{ specId: string; version: string }>();
  const query = useSpecsGetVersion(specId, Number(version));
  if (query.isPending) return <PageSkeleton label="Loading the workspace" />;
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        thing="version"
        backHref={`/specs/${specId}`}
        backLabel="Back to the specification"
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <Workspace version={query.data} />;
}

function Workspace({ version }: { version: SpecVersionRead }) {
  const versionHref = `/specs/${version.spec.id}/versions/${version.number}`;
  const approved = version.status === "approved";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs
        items={specCrumbs(version.spec, { label: `v${version.number}`, href: versionHref }, { label: "Workspace" })}
      />
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            Workspace
            <SpecStatusBadge status={version.status} />
          </span>
        }
        title={<span className="font-mono">{version.label}</span>}
        actions={
          <Button variant="outline" asChild>
            <Link href={versionHref}>
              <ArrowLeft aria-hidden />
              Back to v{version.number}
            </Link>
          </Button>
        }
      />

      {approved ? (
        <EmptyState icon={Briefcase} title="Workspace" text="Nothing here yet." />
      ) : (
        <Notice tone="warning" icon={Lock} title="Only approved versions have a workspace">
          <p>{version.label} isn&apos;t approved yet. Its workspace opens once a reviewer approves it.</p>
        </Notice>
      )}
    </div>
  );
}
