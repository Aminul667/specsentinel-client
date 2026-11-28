"use client";

import { LoaderCircle, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useProjectsSetProjectStatus } from "@/api/generated/endpoints/projects/projects";
import { useStudiesSetStudyStatus } from "@/api/generated/endpoints/studies/studies";
import type { ProjectRef, ProjectStatus, StudyRef } from "@/api/generated/models";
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
import { nextStatus, PROJECT_STATUSES, statusChangeText, type StatusOf } from "../status";

const BADGE = "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap";

/** A project's or study's status as a badge (Ongoing, Completed, Re-opened). */
export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <span className={cn(BADGE, PROJECT_STATUSES[status].className, className)}>{PROJECT_STATUSES[status].label}</span>
  );
}

type StatusToggleProps = {
  /** e.g. "BX-100" or "study 1001". */
  name: string;
  what: StatusOf;
  status: ProjectStatus;
  /** Only the owner can change it; for everyone else it's just the badge. */
  canChange: boolean;
  /** Saves the new status (throws on failure). */
  onChange: (to: ProjectStatus) => Promise<unknown>;
};

/**
 * A project's or study's status; for its owner, clicking it (after a confirmation) completes it,
 * which makes it read-only, or re-opens it.
 */
function StatusToggle({ name, what, status, canChange, onChange }: StatusToggleProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  if (!canChange) return <StatusBadge status={status} />;

  const to = nextStatus(status);
  const text = statusChangeText(name, to, what);

  return (
    <>
      <button
        type="button"
        title={text.action}
        aria-label={`Status: ${PROJECT_STATUSES[status].label}. ${text.action}`}
        // Inside a clickable table row: don't open it
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className={cn(
          BADGE,
          PROJECT_STATUSES[status].className,
          "outline-none hover:ring-2 hover:ring-current/30 focus-visible:ring-3 focus-visible:ring-ring/50",
        )}
      >
        {PROJECT_STATUSES[status].label}
      </button>
      <AlertDialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
        <AlertDialogContent onClick={(event) => event.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>{text.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <Button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await onChange(to);
                  toast.success(to === "completed" ? `${name} is completed` : `${name} is re-opened`);
                  setOpen(false);
                } catch (error) {
                  toast.error(getApiErrorMessage(error));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving && <LoaderCircle className="animate-spin" aria-hidden />}
              {text.action}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** A project's status, which its owner changes by clicking it. */
export function ProjectStatusToggle({
  project,
  canChange,
}: {
  project: { id: string; code: string; status: ProjectStatus };
  canChange: boolean;
}) {
  const change = useProjectsSetProjectStatus();
  const refresh = useRefreshProjectData();
  return (
    <StatusToggle
      name={project.code}
      what="project"
      status={project.status}
      canChange={canChange}
      onChange={async (status) => {
        await change.mutateAsync({ projectId: project.id, data: { status } });
        await refresh();
      }}
    />
  );
}

/** A study's status, which its owner changes by clicking it. */
export function StudyStatusToggle({
  study,
  canChange,
}: {
  study: { id: string; number: string; status: ProjectStatus };
  canChange: boolean;
}) {
  const change = useStudiesSetStudyStatus();
  const refresh = useRefreshProjectData();
  return (
    <StatusToggle
      name={`Study ${study.number}`}
      what="study"
      status={study.status}
      canChange={canChange}
      onChange={async (status) => {
        await change.mutateAsync({ studyId: study.id, data: { status } });
        await refresh();
      }}
    />
  );
}

/**
 * Inside a completed project or study: it's read-only, and who can change that. The project's
 * completion comes first (it locks everything in it).
 */
export function CompletedNotice({ project, study }: { project: ProjectRef; study?: StudyRef }) {
  const what =
    project.status === "completed"
      ? `Project ${project.code}`
      : study?.status === "completed"
        ? `Study ${study.number}`
        : null;
  if (!what) return null;
  return (
    <Notice tone="neutral" icon={Lock} title={`${what} is completed`}>
      <p>Everything in it is read-only. Its owner can re-open it to make changes.</p>
    </Notice>
  );
}
