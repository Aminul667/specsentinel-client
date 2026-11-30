"use client";

import { ArrowRight, FolderKanban, FolderPlus } from "lucide-react";
import Link from "next/link";

import { useProjectsListProjects } from "@/api/generated/endpoints/projects/projects";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { CreateProjectDialog } from "@/features/projects/components/ProjectFormDialog";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** Your most recently updated projects. */
export function ProjectsCard() {
  const projects = useProjectsListProjects({ limit: 5 });

  return (
    <DashboardCard
      title="Your projects"
      description="Most recently updated first."
      action={
        <Button asChild variant="ghost" size="sm">
          <Link href="/projects">
            View all
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      }
    >
      {projects.isPending ? (
        <CardSkeleton rows={3} height="h-8" label="Loading your projects" />
      ) : projects.isError ? (
        <CardLoadError error={projects.error} what="your projects" />
      ) : projects.data.data.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          text="Start with a project for your compound or program."
          action={
            <CreateProjectDialog
              trigger={
                <Button>
                  <FolderPlus aria-hidden />
                  New project
                </Button>
              }
            />
          }
        />
      ) : (
        <ul className="grid gap-1">
          {projects.data.data.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm outline-none hover:bg-muted focus-visible:bg-muted"
              >
                <span className="min-w-0 truncate font-medium">{project.code}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {project.studyCount} {project.studyCount === 1 ? "study" : "studies"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
