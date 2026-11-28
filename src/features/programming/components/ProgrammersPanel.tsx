"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Briefcase, UserCog } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useCommentsListMentionablePeople } from "@/api/generated/endpoints/comments/comments";
import {
  getProgrammingListAssignmentsQueryKey,
  useProgrammingListAssignments,
  useProgrammingSetAssignments,
} from "@/api/generated/endpoints/programming/programming";
import type { AssignmentRead, AssignmentRole, PersonRead, SpecVersionRead } from "@/api/generated/models";
import { AppForm, AppMultiSelectField, AppSubmitButton } from "@/components/app-form";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { FormDialog } from "@/components/shared/FormDialog";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks/useMe";
import { ProgressBar } from "./StatusParts";

const ROLES: { role: AssignmentRole; title: string }[] = [
  { role: "main_programmer", title: "Main programmers" },
  { role: "qc_programmer", title: "QC programmers" },
];

/**
 * The version header's programming buttons, on an approved version: your own workspace, and for
 * owners the choice of programmers.
 */
export function ProgrammingActions({ version }: { version: SpecVersionRead }) {
  const assignments = useProgrammingListAssignments(version.spec.id, version.number);
  const isOwner = version.permissions.includes("share");
  return (
    <>
      <Button variant="outline" className={ACTION_TINTS.workspace} asChild>
        <Link href={`/specs/${version.spec.id}/versions/${version.number}/workspace`}>
          <Briefcase aria-hidden />
          My workspace
        </Link>
      </Button>
      {isOwner && assignments.data && <AssignDialog version={version} assignments={assignments.data} />}
    </>
  );
}

/** On an approved version: who's assigned as main and QC programmer, and for owners each one's progress. */
export function ProgrammersPanel({ version }: { version: SpecVersionRead }) {
  const assignments = useProgrammingListAssignments(version.spec.id, version.number);

  return (
    <section aria-labelledby="programmers-heading" className="grid gap-4">
      <SectionHeader
        id="programmers-heading"
        title="Programmers"
        description="Who derives the dataset from this version. Everyone has a private workspace to track their own progress (My workspace, at the top)."
      />
      {assignments.isPending ? (
        <Skeleton className="h-20 w-full" />
      ) : assignments.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load who&apos;s assigned.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {ROLES.map(({ role, title }) => {
            const people = assignments.data.filter((assignment) => assignment.role === role);
            return (
              <section key={role} className="grid content-start gap-3" aria-label={title}>
                <h3 className="text-sm font-medium">{title}</h3>
                {people.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nobody yet.</p>
                ) : (
                  <ul className="grid gap-3">
                    {people.map((assignment) => (
                      <li key={assignment.person.userId} className="grid gap-2">
                        <span className="flex items-center gap-2 text-sm">
                          <UserAvatar user={assignment.person} size="sm" />
                          {assignment.person.name}
                        </span>
                        {/* Owners only: their counts, never their marks */}
                        {assignment.counts && <ProgressBar counts={assignment.counts} className="pl-8" />}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

const assignForm = z.object({
  mainProgrammerIds: z.array(z.string()),
  qcProgrammerIds: z.array(z.string()),
});

/** Owners pick the main and QC programmers among people who already have access. */
function AssignDialog({ version, assignments }: { version: SpecVersionRead; assignments: AssignmentRead[] }) {
  const [open, setOpen] = useState(false);
  const me = useMe().data;
  const queryClient = useQueryClient();
  const others = useCommentsListMentionablePeople(version.spec.id, { query: { enabled: open } });
  const save = useProgrammingSetAssignments();
  const ids = (role: AssignmentRole) => assignments.filter((a) => a.role === role).map((a) => a.person.userId);

  // Everyone with access: the others, and yourself
  const people: PersonRead[] = [
    ...(me ? [{ userId: me.id, name: `${me.name} (you)`, email: me.email, imageUrl: me.imageUrl }] : []),
    ...(others.data ?? []),
  ];
  const options = people.map((person) => ({ value: person.userId, label: person.name, description: person.email }));

  return (
    <FormDialog
      title="Assign programmers"
      description="Pick among the people who have access to this specification. To add someone else, share it with them first."
      trigger={
        <Button variant="outline" className={ACTION_TINTS.assign}>
          <UserCog aria-hidden />
          Assign programmers
        </Button>
      }
      open={open}
      onOpenChange={setOpen}
    >
      {others.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <AppForm
          schema={assignForm}
          defaultValues={{ mainProgrammerIds: ids("main_programmer"), qcProgrammerIds: ids("qc_programmer") }}
          onSubmit={async (values) => {
            const saved = await save.mutateAsync({ specId: version.spec.id, number: version.number, data: values });
            queryClient.setQueryData(getProgrammingListAssignmentsQueryKey(version.spec.id, version.number), saved);
            toast.success("Programmers saved", { description: "Anyone newly assigned gets an email." });
            setOpen(false);
          }}
        >
          <AppMultiSelectField
            name="mainProgrammerIds"
            label="Main programmers"
            options={options}
            placeholder="Nobody yet"
          />
          <AppMultiSelectField
            name="qcProgrammerIds"
            label="QC programmers"
            options={options}
            placeholder="Nobody yet"
          />
          <AppSubmitButton className="justify-self-start">Save</AppSubmitButton>
        </AppForm>
      )}
    </FormDialog>
  );
}
