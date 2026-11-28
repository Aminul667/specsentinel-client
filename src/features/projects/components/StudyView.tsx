"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useStudiesDeleteStudy, useStudiesGetStudy } from "@/api/generated/endpoints/studies/studies";
import type { SpecSummary, StudyRead } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { CompletedNotice, StudyStatusToggle } from "./StatusToggle";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/features/sharing/components/ShareDialog";
import { RoleBadge, SpecStatusBadge } from "@/features/specs/components/Badges";
import { SpecsTable } from "@/features/specs/components/SpecsTable";
import { DATASET_TYPES } from "@/features/specs/labels";
import { formatDate } from "@/lib/format";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { EditStudyDialog } from "./StudyFormDialog";

/** /studies/[studyId]: study details and its specifications. */
export function StudyView() {
  const { studyId } = useParams<{ studyId: string }>();
  const study = useStudiesGetStudy(studyId);

  if (study.isPending) return <PageSkeleton label="Loading the study" />;
  if (study.isError) {
    return (
      <LoadError
        error={study.error}
        thing="study"
        backHref="/projects"
        backLabel="Back to projects"
        onRetry={() => void study.refetch()}
      />
    );
  }
  return <StudyDetails study={study.data} />;
}

function StudyDetails({ study }: { study: StudyRead }) {
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const remove = useStudiesDeleteStudy();
  const can = (permission: string) => study.permissions.includes(permission);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs
        items={[
          { label: "Projects", href: "/projects" },
          { label: study.project.code, href: `/projects/${study.project.id}` },
          { label: study.number },
        ]}
      />
      <PageHeader
        eyebrow={
          <>
            <span>Study{study.phase ? ` · ${study.phase}` : ""}</span>
            <StudyStatusToggle
              study={study}
              canChange={study.myRole === "owner" && study.project.status !== "completed"}
            />
            <RoleBadge role={study.myRole} innerAccess={study.innerAccess} level="study" />
          </>
        }
        title={study.title ? `${study.number} · ${study.title}` : `Study ${study.number}`}
        description={study.description}
        actions={
          <>
            <ShareButton
              place="studies"
              placeId={study.id}
              placeLabel={`study ${study.number}`}
              inheritedNote={`People with access to project ${study.project.code} also have access to this study.`}
              afterLeaveHref={`/projects/${study.project.id}`}
              permissions={study.permissions}
            />
            {can("edit") && (
              <EditStudyDialog
                study={study}
                trigger={
                  <Button variant="outline" className={ACTION_TINTS.edit}>
                    <Pencil aria-hidden />
                    Edit
                  </Button>
                }
              />
            )}
            {can("delete") && (
              <ConfirmDeleteDialog
                thing={`study ${study.number}`}
                consequence="Its specifications and their versions are deleted too. This can't be undone from the app."
                onConfirm={async () => {
                  await remove.mutateAsync({ studyId: study.id });
                  toast.success(`Study ${study.number} deleted`);
                  router.push(`/projects/${study.project.id}`);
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
      <CompletedNotice project={study.project} study={study} />
      <SpecsTable study={study} />
    </div>
  );
}

export function SpecRow({ spec, showStudy = false }: { spec: SpecSummary; showStudy?: boolean }) {
  return (
    <Link
      href={`/specs/${spec.id}`}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted"
    >
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate font-mono text-sm font-medium">{spec.versionLabel}</span>
        <span className="truncate text-sm text-muted-foreground">
          {[
            showStudy ? `${spec.project.code} · Study ${spec.study.number}` : null,
            DATASET_TYPES[spec.datasetType].label,
            spec.customName,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <SpecStatusBadge status={spec.currentStatus} />
      <span className="text-sm text-muted-foreground tabular-nums">Updated {formatDate(spec.updatedAt)}</span>
    </Link>
  );
}
