"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useProjectsCreateProject, useProjectsUpdateProject } from "@/api/generated/endpoints/projects/projects";
import type { ProjectRead } from "@/api/generated/models";
import { AppForm, AppInputField, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { IDENTIFIER_HINT, projectCreateSchema, projectUpdateSchema } from "../schema";

function DetailFields() {
  return (
    <>
      <AppInputField name="title" label="Title (optional)" placeholder="BX-100 development program" />
      <AppInputField name="compound" label="Compound (optional)" placeholder="BX-100" />
      <AppInputField name="indication" label="Indication (optional)" placeholder="Condition being studied" />
      <AppTextareaField name="description" label="Description (optional)" rows={4} />
    </>
  );
}

/** "New project" button and dialog. Opens the project after creating it. */
export function CreateProjectDialog({ trigger }: { trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const create = useProjectsCreateProject();

  return (
    <FormDialog
      title="New project"
      description="A project groups the studies of one compound or development program."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        schema={projectCreateSchema}
        defaultValues={{ code: "", title: "", compound: "", indication: "", description: "" }}
        onSubmit={async (values) => {
          const project = await create.mutateAsync({ data: values });
          await refresh();
          toast.success(`Project ${project.code} created`);
          setOpen(false);
          router.push(`/projects/${project.id}`);
        }}
      >
        <AppInputField
          name="code"
          label="Project code"
          placeholder="BX-100"
          autoComplete="off"
          className="uppercase"
          description={`Used to identify the project. ${IDENTIFIER_HINT}`}
        />
        <DetailFields />
        <AppSubmitButton className="justify-self-start">Create project</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/**
 * Edit dialog for an existing project (the code can't change). Opens from its own
 * `trigger` button, or pass `open`/`onOpenChange` to open it from elsewhere (a row menu).
 */
export function EditProjectDialog({
  project,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  project: ProjectRead;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const refresh = useRefreshProjectData();
  const update = useProjectsUpdateProject();

  return (
    <FormDialog
      title={`Edit project ${project.code}`}
      description="Change the project's details. The code stays the same."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={projectUpdateSchema}
        defaultValues={{
          title: project.title ?? "",
          compound: project.compound ?? "",
          indication: project.indication ?? "",
          description: project.description ?? "",
        }}
        onSubmit={async (values) => {
          await update.mutateAsync({ projectId: project.id, data: values });
          await refresh();
          toast.success("Project saved");
          setOpen(false);
        }}
      >
        <DetailFields />
        <AppSubmitButton className="justify-self-start">Save project</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
