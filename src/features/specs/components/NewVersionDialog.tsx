"use client";

import { toast } from "sonner";
import { z } from "zod";

import { useSpecsStartNextVersion } from "@/api/generated/endpoints/specs/specs";
import type { SpecRead, SpecVersionRead } from "@/api/generated/models";
import { AppForm, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { FormDialog } from "@/components/shared/FormDialog";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { newVersionBlockedReason, nextVersionNumber } from "../versionLinks";

const PickSpec = z.object({ specId: z.string().min(1, "Pick a specification.") });

/** The choices: one per specification, greyed out with the reason when it can't get a new version. */
export function newVersionOptions(specs: readonly SpecRead[]) {
  return specs.map((spec) => ({
    value: spec.id,
    label: `${spec.identifier}-v${nextVersionNumber(spec)}`,
    description: spec.currentVersion === null ? undefined : `A copy of ${spec.versionLabel}`,
    disabledReason: newVersionBlockedReason(spec) ?? undefined,
  }));
}

type NewVersionDialogProps = {
  specs: readonly SpecRead[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** After it's created (the study page just shows the new row; the version page opens it). */
  onCreated?: (version: SpecVersionRead) => void;
};

/** Starts the next version of a specification as a draft copy of its latest (approved) version. */
export function NewVersionDialog({ specs, open, onOpenChange, onCreated }: NewVersionDialogProps) {
  const start = useSpecsStartNextVersion();
  const refresh = useRefreshProjectData();
  const options = newVersionOptions(specs);
  const available = options.filter((option) => !option.disabledReason);

  return (
    <FormDialog
      title="New version"
      description="It starts as a draft copy of the specification's latest version, which must be approved."
      open={open}
      onOpenChange={onOpenChange}
    >
      <AppForm
        key={open ? "open" : "closed"}
        schema={PickSpec}
        // The only one that can get a new version is picked already
        defaultValues={{ specId: available.length === 1 ? available[0].value : "" }}
        onSubmit={async ({ specId }) => {
          const version = await start.mutateAsync({ specId });
          await refresh();
          toast.success(`${version.label} started as a copy of v${version.number - 1}`);
          onOpenChange(false);
          onCreated?.(version);
        }}
      >
        <AppRadioCardsField name="specId" label="Specification" options={options} />
        <AppSubmitButton className="justify-self-start" disabled={available.length === 0}>
          Create version
        </AppSubmitButton>
      </AppForm>
    </FormDialog>
  );
}
