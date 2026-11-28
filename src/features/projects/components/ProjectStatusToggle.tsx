"use client";

import { LoaderCircle, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useProjectsSetProjectStatus } from "@/api/generated/endpoints/projects/projects";
import type { ProjectRef, ProjectStatus } from "@/api/generated/models";
import { Notice } from "@/components/shared/Notice";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { nextStatus, PROJECT_STATUSES, statusChangeText } from "../status";

const BADGE = "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap";

/** A project's status as a badge (Ongoing, Completed, Re-opened). */
export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <span className={cn(BADGE, PROJECT_STATUSES[status].className, className)}>{PROJECT_STATUSES[status].label}</span>
  );
}

type ProjectStatusToggleProps = {
  project: { id: string; code: string; status: ProjectStatus };
  /** Only the owner can change it; for everyone else it's just the badge. */
  canChange: boolean;
};

/**
 * The project's status; for its owner, clicking it (after a confirmation) completes the project,
 * which makes it read-only, or re-opens it.
 */
export function ProjectStatusToggle({ project, canChange }: ProjectStatusToggleProps) {
  const [open, setOpen] = useState(false);
  const change = useProjectsSetProjectStatus();
  const refresh = useRefreshProjectData();
  if (!canChange) return <ProjectStatusBadge status={project.status} />;

  const to = nextStatus(project.status);
  const text = statusChangeText(project.code, to);

  return (
    <>
      <button
        type="button"
        title={text.action}
        aria-label={`Status: ${PROJECT_STATUSES[project.status].label}. ${text.action}`}
        // Inside a clickable table row: don't open the project
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className={cn(
          BADGE,
          PROJECT_STATUSES[project.status].className,
          "outline-none hover:ring-2 hover:ring-current/30 focus-visible:ring-3 focus-visible:ring-ring/50",
        )}
      >
        {PROJECT_STATUSES[project.status].label}
      </button>
      <AlertDialog open={open} onOpenChange={(next) => !change.isPending && setOpen(next)}>
        <AlertDialogContent onClick={(event) => event.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>{text.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending}>Cancel</AlertDialogCancel>
            <Button
              disabled={change.isPending}
              onClick={async () => {
                try {
                  await change.mutateAsync({ projectId: project.id, data: { status: to } });
                  await refresh();
                  toast.success(to === "completed" ? `${project.code} is completed` : `${project.code} is re-opened`);
                  setOpen(false);
                } catch (error) {
                  toast.error(getApiErrorMessage(error));
                }
              }}
            >
              {change.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
              {text.action}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** On anything inside a completed project: it's read-only, and who can change that. */
export function ProjectCompletedNotice({ project }: { project: ProjectRef }) {
  if (project.status !== "completed") return null;
  return (
    <Notice tone="neutral" icon={Lock} title={`Project ${project.code} is completed`}>
      <p>Everything in it is read-only. Its owner can re-open it to make changes.</p>
    </Notice>
  );
}
