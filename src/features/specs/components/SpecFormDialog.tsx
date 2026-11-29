"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useSpecsCreateSpec, useSpecsUpdateSpec } from "@/api/generated/endpoints/specs/specs";
import type { SpecSummary } from "@/api/generated/models";
import { SpecsCreateSpecBody, SpecsUpdateSpecBody } from "@/api/generated/zod/specs/specs.zod";
import { AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { createPath } from "../versionLinks";

const NAME_HINT = "Letters, digits, dots, dashes and underscores. Each version is named <name>-v<number>.";

/** The number field gives text; the API wants a whole number from 1. */
const CreateSpecForm = SpecsCreateSpecBody.extend({
  startVersion: z.coerce.number<string | number>().int().min(1).max(999),
});

/** "New specification" button and dialog: a name and the first version's number, then its setup. */
export function CreateSpecDialog({
  studyId,
  studyNumber,
  trigger,
}: {
  studyId: string;
  studyNumber: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const create = useSpecsCreateSpec();

  return (
    <FormDialog
      title={`New specification for study ${studyNumber}`}
      description="Next you set up its first version: the output dataset, its sources and the specification table."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={CreateSpecForm}
        defaultValues={{ name: `spec-${studyNumber}`, startVersion: 1 }}
        onSubmit={async (values) => {
          const spec = await create.mutateAsync({ studyId, data: values });
          await refresh();
          toast.success(`${spec.versionLabel} created: set it up next`);
          setOpen(false);
          router.push(createPath(spec.id));
        }}
      >
        <AppInputField name="name" label="Name" description={NAME_HINT} autoComplete="off" className="font-mono" />
        <AppInputField
          name="startVersion"
          label="Version"
          description="The first version's number, usually 1. Later versions count up from it."
          type="number"
          min={1}
          max={999}
          step={1}
          inputMode="numeric"
          className="w-28 tabular-nums"
        />
        <AppSubmitButton className="justify-self-start">Create specification</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/** Rename a specification: every version's name follows (spec-1001-v2 becomes new-name-v2). */
export function RenameSpecDialog({
  spec,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  spec: Pick<SpecSummary, "id" | "identifier">;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const refresh = useRefreshProjectData();
  const update = useSpecsUpdateSpec();

  return (
    <FormDialog
      title={`Rename ${spec.identifier}`}
      description="Every version's name follows the new name."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={SpecsUpdateSpecBody.required()}
        defaultValues={{ name: spec.identifier }}
        onSubmit={async (values) => {
          await update.mutateAsync({ specId: spec.id, data: values });
          await refresh();
          toast.success("Name saved");
          setOpen(false);
        }}
      >
        <AppInputField name="name" label="Name" description={NAME_HINT} autoComplete="off" className="font-mono" />
        <AppSubmitButton className="justify-self-start">Save name</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
