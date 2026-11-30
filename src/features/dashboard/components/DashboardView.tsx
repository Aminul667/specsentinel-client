"use client";

import { ArrowRight, FileStack, FolderKanban, FolderPlus, MailWarning } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { useAuthResendVerification } from "@/api/generated/endpoints/auth/auth";
import { useProjectsListProjects } from "@/api/generated/endpoints/projects/projects";
import { useSpecsRecentSpecs } from "@/api/generated/endpoints/specs/specs";
import type { CurrentUser } from "@/api/generated/models";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks/useMe";
import { CreateProjectDialog } from "@/features/projects/components/ProjectFormDialog";
import { SpecRow } from "@/features/projects/components/StudyView";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { firstNameOf } from "@/lib/format";
import { InvitationsCard } from "./InvitationsCard";
import { WaitingReviewsCard } from "./WaitingReviewsCard";

export function DashboardView() {
  const { data: user } = useMe();
  if (!user) return <DashboardSkeleton />;

  const firstName = firstNameOf(user.name);

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <div className="grid gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">Welcome, {firstName}</h2>
        <p className="text-muted-foreground">Pick up where you left off.</p>
      </div>

      {!user.emailVerified && <VerifyEmailReminder user={user} />}

      <InvitationsCard />
      <WaitingReviewsCard />

      <div className="grid gap-6 lg:grid-cols-3">
        <RecentSpecsCard />
        <ProjectsCard />
      </div>
    </div>
  );
}

/** Same layout as the dashboard, shown while the signed-in user loads. */
function DashboardSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6" aria-busy="true" aria-label="Loading your dashboard">
      <div className="grid gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 w-full rounded-xl lg:col-span-2" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

function RecentSpecsCard() {
  const recent = useSpecsRecentSpecs({ limit: 8 });

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Recent specifications</CardTitle>
        <CardDescription>The latest specifications you work on or review, across all projects.</CardDescription>
      </CardHeader>
      <CardContent>
        {recent.isPending ? (
          <div className="grid gap-2" aria-busy="true" aria-label="Loading recent specifications">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : recent.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(recent.error, "Couldn't load your recent specifications.")}
          </p>
        ) : recent.data.length === 0 ? (
          <EmptyState
            icon={FileStack}
            title="No specifications yet"
            text="Specifications live in a study, inside a project. Open a project to add a study, then create its specifications."
            action={
              <Button asChild variant="outline">
                <Link href="/projects">Go to projects</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid divide-y rounded-lg border">
            {recent.data.map((spec) => (
              <li key={spec.id}>
                <SpecRow spec={spec} showStudy />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ProjectsCard() {
  const projects = useProjectsListProjects({ limit: 5 });

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Your projects</CardTitle>
        <CardDescription>Most recently updated first.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {projects.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : projects.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(projects.error, "Couldn't load your projects.")}
          </p>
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
          <>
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
            <Button asChild variant="ghost" size="sm" className="justify-self-start">
              <Link href="/projects">
                View all projects
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function VerifyEmailReminder({ user }: { user: CurrentUser }) {
  const resend = useAuthResendVerification({
    mutation: {
      onSuccess: () => toast.success("Verification email sent", { description: `Check ${user.email}.` }),
      onError: (error) => toast.error("Couldn't send the email", { description: getApiErrorMessage(error) }),
    },
  });

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-lg bg-warning px-4 py-3 text-sm text-warning-foreground sm:flex-row sm:items-center"
    >
      <MailWarning className="size-5 shrink-0" aria-hidden />
      <p className="flex-1">
        Please verify your email address. We sent a link to <strong>{user.email}</strong>; you&apos;ll need a verified
        email to accept invitations.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => resend.mutate({ data: { email: user.email } })}
        disabled={resend.isPending || resend.isSuccess}
      >
        {resend.isSuccess ? "Email sent" : resend.isPending ? "Sending…" : "Send the link again"}
      </Button>
    </div>
  );
}
