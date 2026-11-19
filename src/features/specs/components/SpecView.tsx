"use client";

import { FileCog, Pencil, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSpecsDeleteSpec, useSpecsGetSpec } from "@/api/generated/endpoints/specs/specs";
import type { SpecRead } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { formatDateTime } from "@/lib/format";
import { DATASET_TYPES } from "../labels";
import { RoleBadge, SpecStatusBadge } from "./Badges";
import { RenameSpecDialog } from "./SpecFormDialog";

/** /specs/[specId]: a specification's header and versions (the editor comes later). */
export function SpecView() {
  const { specId } = useParams<{ specId: string }>();
  const spec = useSpecsGetSpec(specId);

  if (spec.isPending) return <PageSkeleton label="Loading the specification" />;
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
  return <SpecDetails spec={spec.data} />;
}

function SpecDetails({ spec }: { spec: SpecRead }) {
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const remove = useSpecsDeleteSpec();
  const can = (permission: string) => spec.permissions.includes(permission);

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <AppBreadcrumbs
        items={[
          { label: "Projects", href: "/projects" },
          { label: spec.project.code, href: `/projects/${spec.project.id}` },
          { label: spec.study.number, href: `/studies/${spec.study.id}` },
          { label: spec.identifier },
        ]}
      />
      <PageHeader
        eyebrow={
          <>
            <span>{DATASET_TYPES[spec.datasetType].label} specification</span>
            <SpecStatusBadge status={spec.currentStatus} />
            <RoleBadge role={spec.myRole} />
          </>
        }
        title={<span className="font-mono">{spec.versionLabel}</span>}
        description={spec.customName}
        actions={
          <>
            {can("edit") && (
              <RenameSpecDialog
                spec={spec}
                trigger={
                  <Button variant="outline">
                    <Pencil aria-hidden />
                    Rename
                  </Button>
                }
              />
            )}
            {can("delete") && (
              <ConfirmDeleteDialog
                thing={spec.identifier}
                consequence="All its versions are deleted too. This can't be undone from the app."
                onConfirm={async () => {
                  await remove.mutateAsync({ specId: spec.id });
                  toast.success(`${spec.identifier} deleted`);
                  router.push(`/studies/${spec.study.id}`);
                  await refresh();
                }}
                trigger={
                  <Button variant="ghost" className="text-destructive hover:text-destructive">
                    <Trash2 aria-hidden />
                    Delete
                  </Button>
                }
              />
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Content</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={FileCog}
              title="The specification editor is coming next"
              text="Sources, variables, derivations, codelists and the rest of the content will be edited here."
            />
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Versions</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid divide-y rounded-lg border">
              {spec.versions.map((version) => (
                <li key={version.number} className="grid gap-1 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-medium">{version.label}</span>
                    <SpecStatusBadge status={version.status} />
                  </div>
                  <span className="text-xs text-muted-foreground">Updated {formatDateTime(version.updatedAt)}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
