"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useProjectsDeleteProject, useProjectsGetProject } from "@/api/generated/endpoints/projects/projects";
import type { ProjectRead } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/features/sharing/components/ShareDialog";
import { RoleBadge } from "@/features/specs/components/Badges";
import { ProjectCompletedNotice, ProjectStatusToggle } from "./ProjectStatusToggle";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { EditProjectDialog } from "./ProjectFormDialog";
import { StudiesTable } from "./StudiesTable";

/** /projects/[projectId]: project details and its studies. */
export function ProjectView() {
  const { projectId } = useParams<{ projectId: string }>();
  const project = useProjectsGetProject(projectId);

  if (project.isPending) return <PageSkeleton label="Loading the project" />;
  if (project.isError) {
    return (
      <LoadError
        error={project.error}
        thing="project"
        backHref="/projects"
        backLabel="Back to projects"
        onRetry={() => void project.refetch()}
      />
    );
  }
  return <ProjectDetails project={project.data} />;
}

function ProjectDetails({ project }: { project: ProjectRead }) {
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const remove = useProjectsDeleteProject();
  const can = (permission: string) => project.permissions.includes(permission);

  const details = [
    ["Compound", project.compound],
    ["Indication", project.indication],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs items={[{ label: "Projects", href: "/projects" }, { label: project.code }]} />
      <PageHeader
        eyebrow={
          <>
            <span>Project</span>
            <ProjectStatusToggle project={project} canChange={project.myRole === "owner"} />
            <RoleBadge role={project.myRole} innerAccess={project.innerAccess} />
          </>
        }
        title={project.title ? `${project.code} · ${project.title}` : project.code}
        description={project.description}
        actions={
          <>
            <ShareButton
              place="projects"
              placeId={project.id}
              placeLabel={`project ${project.code}`}
              afterLeaveHref="/projects"
              permissions={project.permissions}
            />
            {can("edit") && (
              <EditProjectDialog
                project={project}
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
                thing={`project ${project.code}`}
                consequence="Its studies and specifications are deleted too. This can't be undone from the app."
                onConfirm={async () => {
                  await remove.mutateAsync({ projectId: project.id });
                  toast.success(`Project ${project.code} deleted`);
                  router.push("/projects");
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
      <ProjectCompletedNotice project={project} />

      {details.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <StudiesTable project={project} />
    </div>
  );
}
