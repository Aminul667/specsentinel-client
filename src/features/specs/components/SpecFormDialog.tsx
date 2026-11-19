"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useSpecsCreateSpec, useSpecsUpdateSpec } from "@/api/generated/endpoints/specs/specs";
import { type DatasetType, DatasetType as DatasetTypes, type SpecSummary } from "@/api/generated/models";
import { SpecsCreateSpecBody, SpecsUpdateSpecBody } from "@/api/generated/zod/specs/specs.zod";
import { AppForm, AppInputField, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { DATASET_TYPES } from "../labels";

const CUSTOM_NAME_HINT = "Optional. Shown next to the automatic name, e.g. “PopPK Phase 1 dose escalation”.";

/** "New specification" button and dialog. Opens the specification after creating it. */
export function CreateSpecDialog({
  studyId,
  studyNumber,
  existingTypes,
  trigger,
}: {
  studyId: string;
  studyNumber: string;
  /** Types this study already has (one specification per type). */
  existingTypes: DatasetType[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const create = useSpecsCreateSpec();

  const options = Object.values(DatasetTypes).map((type) => ({
    value: type,
    label: `${DATASET_TYPES[type].label} · SPEC-${studyNumber}-${type}`,
    description: DATASET_TYPES[type].description,
    disabledReason: existingTypes.includes(type) ? "This study already has one." : undefined,
  }));
  const firstFree = options.find((option) => !option.disabledReason)?.value;

  return (
    <FormDialog
      title={`New specification for study ${studyNumber}`}
      description="Each dataset type gets one specification, named automatically. Next you fill in its dataset basics to create v1."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={SpecsCreateSpecBody}
        defaultValues={{ datasetType: firstFree, customName: "" }}
        onSubmit={async (values) => {
          const spec = await create.mutateAsync({ studyId, data: values });
          await refresh();
          toast.success(`${spec.versionLabel} created`);
          setOpen(false);
          router.push(`/specs/${spec.id}`);
        }}
      >
        <AppRadioCardsField name="datasetType" label="Dataset type" options={options} />
        <AppInputField name="customName" label="Custom name" description={CUSTOM_NAME_HINT} />
        <AppSubmitButton className="justify-self-start" disabled={!firstFree}>
          Create specification
        </AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}

/** "Rename" button and dialog: change or remove the custom name. */
export function RenameSpecDialog({
  spec,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  spec: Pick<SpecSummary, "id" | "identifier" | "customName">;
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
      description="The automatic name never changes; the custom name is shown next to it."
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={SpecsUpdateSpecBody}
        defaultValues={{ customName: spec.customName ?? "" }}
        onSubmit={async (values) => {
          await update.mutateAsync({ specId: spec.id, data: values });
          await refresh();
          toast.success("Name saved");
          setOpen(false);
        }}
      >
        <AppInputField name="customName" label="Custom name" description="Leave empty to remove it." />
        <AppSubmitButton className="justify-self-start">Save name</AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
