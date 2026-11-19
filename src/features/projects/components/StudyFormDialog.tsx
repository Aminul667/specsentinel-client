"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useStudiesCreateStudy, useStudiesUpdateStudy } from "@/api/generated/endpoints/studies/studies";
import type { StudyRead } from "@/api/generated/models";
import { AppForm, AppInputField, AppSubmitButton, AppTextareaField } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { IDENTIFIER_HINT, studyCreateSchema, studyUpdateSchema } from "../schema";

function DetailFields() {
  return (
    <>
      <AppInputField name="title" label="Title (optional)" placeholder="Phase 1 dose escalation in healthy volunteers" />
      <AppInputField name="phase" label="Phase (optional)" placeholder="Phase 1" />
      <AppTextareaField name="description" label="Description (optional)" rows={4} />
    </>
  );
}

/** "Add study" button and dialog. Opens the study after creating it. */
export function CreateStudyDialog({
  projectId,
  projectCode,
  trigger,
}: {
  projectId: string;
  projectCode: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const create = useStudiesCreateStudy();

  return (
    <FormDialog
      title={`Add a study to ${projectCode}`}
      description="Each study holds its own specifications and their versions."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        schema={studyCreateSchema}
        defaultValues={{ number: "", title: "", phase: "", description: "" }}
        onSubmit={async (values) => {
          const study = await create.mutateAsync({ projectId, data: values });
          await refresh();
          toast.success(`Study ${study.number} added`);
          setOpen(false);
          router.push(`/studies/${study.id}`);
        }}
      >
        <AppInputField
          name="number"
          label="Study number"
          placeholder="1001"
          autoComplete="off"
          className="uppercase"
          description={`Appears in specification names (SPEC-1001-PPK). ${IDENTIFIER_HINT}`}
        />
        <DetailFields />
        <AppSubmitButton className="justify-self-start">Add study</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/** "Edit" button and dialog for an existing study (the number can't change). */
export function EditStudyDialog({
  study,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  study: StudyRead;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const refresh = useRefreshProjectData();
  const update = useStudiesUpdateStudy();

  return (
    <FormDialog
      title={`Edit study ${study.number}`}
      description="Change the study's details. The study number stays the same."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={studyUpdateSchema}
        defaultValues={{ title: study.title ?? "", phase: study.phase ?? "", description: study.description ?? "" }}
        onSubmit={async (values) => {
          await update.mutateAsync({ studyId: study.id, data: values });
          await refresh();
          toast.success("Study saved");
          setOpen(false);
        }}
      >
        <DetailFields />
        <AppSubmitButton className="justify-self-start">Save study</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
