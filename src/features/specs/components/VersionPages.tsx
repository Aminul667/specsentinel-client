"use client";

import { ArrowRight, Lock, Minimize2, MoveHorizontal, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  useSpecsCreateVersion,
  useSpecsGetSpec,
  useSpecsGetVersion,
  useSpecsUpdateOutput,
  useSpecsUpdateSources,
} from "@/api/generated/endpoints/specs/specs";
import type { SpecVersionRead } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { Notice } from "@/components/shared/Notice";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { UnsavedChangesGuard } from "@/components/shared/UnsavedChangesGuard";
import { type Step, Stepper } from "@/components/shared/Stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { ApiError } from "@/lib/api/fetcher";
import { formatDateTime } from "@/lib/format";
import { useStoredState } from "@/hooks/useStoredState";
import { cn } from "@/lib/utils";
import { outputToForm, sourcesToForm } from "../content";
import { specCrumbs } from "../crumbs";
import { DATASET_TYPES } from "../labels";
import { currentTab, tabQuery, tabUnavailableReason, VERSION_TABS, type VersionTab } from "../versionTabs";
import { SpecStatusBadge } from "./Badges";
import { ReviewHistory } from "@/features/reviews/components/ReviewHistory";
import { ProgrammersPanel } from "@/features/programming/components/ProgrammersPanel";
import { ReviewPanel } from "@/features/reviews/components/ReviewPanel";
import { CommentsButton } from "@/features/comments/components/CommentsButton";
import { useVersionComments } from "@/features/comments/useVersionComments";
import { CompareLink } from "./CompareLink";
import { ExportButton } from "./ExportMenu";
import { TableStep } from "./TableStep";
import { VersionStats } from "./VersionStats";
import { SpecDocument } from "./SpecDocument";
import { OutputStepForm, SourcesStepForm } from "./StepForms";

// --- Shared ---------------------------------------------------------------------------------

/** Breadcrumbs from Projects down to a specification (and optionally further). */
const STEP_IDS = ["output", "sources", "table"] as const;
type StepId = (typeof STEP_IDS)[number];

const versionHref = (version: SpecVersionRead) => `/specs/${version.spec.id}/versions/${version.number}`;
const stepHref = (version: SpecVersionRead, step: StepId) => `${versionHref(version)}/edit?step=${step}`;

/** The first step still to do, or null when setup is complete. */
function nextStep(version: SpecVersionRead): StepId | null {
  if (version.sources.length === 0) return "sources";
  if (version.columns.length === 0 || version.rows.length === 0) return "table";
  return null;
}

/**
 * The wizard's steps. Before the version exists only step 1 is open; after that, every
 * step can be visited. Step 3 holds the columns now; the variables (rows) come next.
 */
function wizardSteps(version: SpecVersionRead | null, current: StepId): Step[] {
  const state = (id: StepId, done: boolean): Step["state"] => (id === current ? "current" : done ? "done" : "todo");
  return [
    {
      id: "output",
      label: "Output dataset",
      hint: "Name, format, sort order",
      state: state("output", version !== null),
      href: version ? stepHref(version, "output") : undefined,
    },
    {
      id: "sources",
      label: "Source datasets",
      hint: "What it's built from",
      state: state("sources", (version?.sources.length ?? 0) > 0),
      href: version ? stepHref(version, "sources") : undefined,
    },
    {
      id: "table",
      label: "Specification table",
      hint: "Columns, then variables",
      state: state("table", (version?.columns.length ?? 0) > 0),
      href: version ? stepHref(version, "table") : undefined,
    },
  ];
}

const FULL_WIDTH_KEY = "specsentinel.specDocumentFullWidth";

/** "Version 2 · Draft": the line above a version page's title. */
function VersionEyebrow({ version }: { version: SpecVersionRead }) {
  return (
    <>
      <span>Version {version.number}</span>
      <SpecStatusBadge status={version.status} />
    </>
  );
}

/** Shown instead of a form the user can't use, with the reason and a way back. */
function NotAllowed({ title, text, backHref }: { title: string; text: string; backHref: string }) {
  return (
    <EmptyState
      icon={Lock}
      title={title}
      text={text}
      action={
        <Button variant="outline" asChild>
          <Link href={backHref}>Back to the specification</Link>
        </Button>
      }
    />
  );
}

/** The API reports fields of `{ output, revision }` as "output => datasetName"; the form's are top-level. */
function withFormPaths(error: unknown) {
  if (error instanceof ApiError) {
    for (const source of error.errorSources) {
      source.path = source.path.replace(/^output => /, "");
    }
  }
  return error;
}

// --- /specs/[specId]/versions/new: step 1, creating v1 ---------------------------------------

export function NewVersionView() {
  const { specId } = useParams<{ specId: string }>();
  const router = useRouter();
  const spec = useSpecsGetSpec(specId);
  const create = useSpecsCreateVersion();
  const refresh = useRefreshProjectData();
  const [dirty, setDirty] = useState(false);

  if (spec.isPending) return <PageSkeleton label="Loading the specification" />;
  if (spec.isError) {
    return (
      <LoadError
        error={spec.error}
        thing="specification"
        backHref="/projects"
        backLabel="Back to projects"
        onRetry={() => void spec.refetch()}
      />
    );
  }

  const data = spec.data;
  const backHref = `/specs/${data.id}`;

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <AppBreadcrumbs items={specCrumbs(data, { label: "Create" })} />
      <PageHeader
        eyebrow={<span>{DATASET_TYPES[data.datasetType].label} specification</span>}
        title="Create specification"
        description={
          <>
            Saving this step creates <span className="font-mono">{data.identifier}-v1</span> as a draft. Each step is
            saved as you go, so you can stop and continue later.
          </>
        }
      />
      {!data.permissions.includes("edit") ? (
        <NotAllowed
          title="You can't create versions of this specification"
          text="Only its owners and editors can. Ask the specification owner for edit access."
          backHref={backHref}
        />
      ) : data.versions.length > 0 ? (
        <NotAllowed
          title={`${data.identifier} has already been created`}
          text="Later versions start as a copy of the latest approved one: use New version on the specification page."
          backHref={backHref}
        />
      ) : (
        <>
          <Stepper steps={wizardSteps(null, "output")} />
          <UnsavedChangesGuard when={dirty} />
          <OutputStepForm
            onDirtyChange={setDirty}
            defaultValues={outputToForm(null)}
            submitLabel="Save and continue"
            back={{ href: backHref, label: "Cancel" }}
            onSubmit={async (values) => {
              const version = await create.mutateAsync({ specId: data.id, data: values });
              await refresh();
              toast.success(`${version.label} created as a draft`);
              router.push(stepHref(version, "sources"));
            }}
          />
        </>
      )}
    </div>
  );
}

// --- /specs/[specId]/versions/[version]: read-only ------------------------------------------

function useVersionFromUrl() {
  const { specId, version } = useParams<{ specId: string; version: string }>();
  return { specId, query: useSpecsGetVersion(specId, Number(version)) };
}

function VersionLoadError({ error, specId, onRetry }: { error: unknown; specId: string; onRetry: () => void }) {
  return (
    <LoadError
      error={error}
      thing="version"
      backHref={`/specs/${specId}`}
      backLabel="Back to the specification"
      onRetry={onRetry}
    />
  );
}

/**
 * One version, read-only ("Edit" while it's a draft): its header, where it stands in review, a
 * line of statistics, then tabs: the specification, its datasets, its review history and (once
 * approved) its programmers. The open tab is in the URL.
 */
export function VersionView() {
  const { specId, query } = useVersionFromUrl();
  if (query.isPending) return <PageSkeleton label="Loading the version" />;
  if (query.isError) {
    return <VersionLoadError error={query.error} specId={specId} onRetry={() => void query.refetch()} />;
  }
  return <VersionDetails version={query.data} />;
}

function VersionDetails({ version }: { version: SpecVersionRead }) {
  const { spec, columns, rows } = version;
  // Like Notion's "Full width": a wide table can use the whole screen (remembered in this browser)
  const [fullWidth, setFullWidth] = useStoredState(FULL_WIDTH_KEY, false, (stored) => stored === "true");
  const canEdit = version.permissions.includes("edit");
  const todo = nextStep(version);
  const incomplete = todo !== null;
  const comments = useVersionComments(version);
  const approved = version.status === "approved";
  const router = useRouter();
  const pathname = usePathname();
  const tab = currentTab(useSearchParams().get("tab"), approved);
  const openTab = (next: VersionTab) => router.replace(`${pathname}${tabQuery(next)}`, { scroll: false });

  return (
    <div className={cn("mx-auto grid w-full gap-6", fullWidth ? "max-w-none" : "max-w-4xl", comments.roomForPanel)}>
      <AppBreadcrumbs items={specCrumbs(spec, { label: `v${version.number}` })} />
      <PageHeader
        eyebrow={<VersionEyebrow version={version} />}
        title={<span className="font-mono">{version.label}</span>}
        description={
          <span className="text-sm">
            Created {formatDateTime(version.createdAt)}
            {version.createdBy ? ` by ${version.createdBy}` : ""} · Updated {formatDateTime(version.updatedAt)}
          </span>
        }
        actions={
          <>
            <CompareLink variant="outline" specId={spec.id} number={version.number} />
            {version.permissions.includes("export") && <ExportButton specId={spec.id} version={version} />}
            {canEdit && !incomplete && (
              <Button variant="outline" asChild>
                <Link href={stepHref(version, "output")}>
                  <Pencil aria-hidden />
                  Edit
                </Link>
              </Button>
            )}
          </>
        }
      />

      {incomplete && (
        <Notice
          tone="warning"
          icon={TriangleAlert}
          title="Setup isn't finished"
          actions={
            canEdit &&
            todo && (
              <Button asChild>
                <Link href={stepHref(version, todo)}>
                  Continue setup
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            )
          }
        >
          <p>
            {todo === "sources"
              ? canEdit
                ? "Add at least one source dataset (step 2)."
                : "Its source datasets haven't been added yet."
              : canEdit
                ? "Add the specification table's columns and at least one row (step 3)."
                : "Its specification table isn't filled in yet."}
          </p>
        </Notice>
      )}
      <ReviewPanel specId={spec.id} version={version} ready={!incomplete} />
      <VersionStats version={version} openThreads={comments.openThreads} />

      <Tabs value={tab} onValueChange={(value) => openTab(value as VersionTab)} className="gap-6">
        <TabsList variant="line" className="h-auto w-full justify-start gap-2 border-b-2 border-foreground/70 pb-1">
          {VERSION_TABS.map(({ id, label }) => {
            const reason = tabUnavailableReason(id, approved);
            const trigger = (
              <TabsTrigger key={id} value={id} disabled={reason !== null} className="flex-none px-2 text-sm">
                {label}
              </TabsTrigger>
            );
            // A tab that can't open says why on hover (a disabled button gets no hover itself)
            return reason ? (
              <Tooltip key={id}>
                <TooltipTrigger asChild>
                  <span tabIndex={0} aria-label={`${label}: ${reason}`} className="cursor-not-allowed">
                    {trigger}
                  </span>
                </TooltipTrigger>
                <TooltipContent>{reason}</TooltipContent>
              </Tooltip>
            ) : (
              trigger
            );
          })}
        </TabsList>

        <TabsContent value="specification" className="grid gap-4">
          <SectionHeader
            title="Specification"
            actions={
              <>
                {rows.length > 0 && (
                  <CommentsButton
                    variant="ghost"
                    size="sm"
                    openThreads={comments.openThreads}
                    onClick={() => comments.openPanel(null)}
                  />
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={fullWidth}
                  onClick={() => setFullWidth(!fullWidth)}
                  title={fullWidth ? "Back to the reading width" : "Use the whole width of the screen"}
                >
                  {fullWidth ? <Minimize2 aria-hidden /> : <MoveHorizontal aria-hidden />}
                  {fullWidth ? "Reading width" : "Full width"}
                </Button>
              </>
            }
          />
          {columns.length === 0 ? (
            <p className="text-sm text-muted-foreground">No columns yet.</p>
          ) : (
            <SpecDocument version={version} comments={comments} />
          )}
        </TabsContent>

        <TabsContent value="datasets" className="grid gap-8">
          <DatasetsTab version={version} />
        </TabsContent>

        <TabsContent value="reviews">
          <ReviewHistory reviews={version.reviews ?? []} />
        </TabsContent>

        {approved && (
          <TabsContent value="programmers">
            <ProgrammersPanel version={version} />
          </TabsContent>
        )}
      </Tabs>
      {comments.panel}
    </div>
  );
}

/** The output dataset this version produces, and the source datasets it's built from. */
function DatasetsTab({ version }: { version: SpecVersionRead }) {
  const { output, sources } = version;
  return (
    <>
      <section aria-labelledby="output-heading" className="grid gap-4">
        <SectionHeader
          id="output-heading"
          title="Output dataset"
          description="The NONMEM dataset this specification produces."
        />
        {output ? (
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Detail label="Dataset name">
              <span className="font-mono">{output.datasetName}</span>
            </Detail>
            <Detail label="Format">{output.datasetFormat}</Detail>
            <Detail label="Label" wide>
              {output.datasetLabel ?? <Missing>No label</Missing>}
            </Detail>
            <Detail label="Sort keys" wide>
              {output.sortKeys.length ? (
                <ol className="flex flex-wrap items-center gap-1.5" aria-label="Sort order">
                  {output.sortKeys.map((key, index) => (
                    <li key={key}>
                      <Badge variant="outline" className="gap-1.5 font-mono">
                        <span className="font-sans text-muted-foreground tabular-nums">{index + 1}</span>
                        {key}
                      </Badge>
                    </li>
                  ))}
                </ol>
              ) : (
                <Missing>Not sorted</Missing>
              )}
            </Detail>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">No output dataset saved.</p>
        )}
      </section>

      <section aria-labelledby="sources-heading" className="grid gap-4">
        <SectionHeader id="sources-heading" title="Source datasets" description="The datasets it's built from." />
        {sources.length ? (
          <div className="overflow-hidden rounded-lg border">
            <Table aria-label="Source datasets">
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4 text-muted-foreground">Name</TableHead>
                  <TableHead className="text-muted-foreground">Model</TableHead>
                  <TableHead className="hidden text-muted-foreground sm:table-cell">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sources.map((source) => (
                  <TableRow key={source.name} className="hover:bg-transparent">
                    <TableCell className="py-2.5 pl-4 font-mono font-medium">{source.name}</TableCell>
                    <TableCell>{source.model ?? <Missing>—</Missing>}</TableCell>
                    <TableCell className="hidden whitespace-normal text-muted-foreground sm:table-cell">
                      {source.description ?? <Missing>—</Missing>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">None yet.</p>
        )}
      </section>
    </>
  );
}

function Detail({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "grid gap-1 sm:col-span-2" : "grid gap-1"}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

function Missing({ children }: { children: React.ReactNode }) {
  return <span className="font-normal text-muted-foreground">{children}</span>;
}

// --- /specs/[specId]/versions/[version]/edit?step=…: the wizard on an existing draft --------

export function EditVersionView() {
  const { specId, query } = useVersionFromUrl();
  if (query.isPending) return <PageSkeleton label="Loading the version" />;
  if (query.isError) {
    return <VersionLoadError error={query.error} specId={specId} onRetry={() => void query.refetch()} />;
  }
  return <EditVersion version={query.data} />;
}

function EditVersion({ version }: { version: SpecVersionRead }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const updateOutput = useSpecsUpdateOutput();
  const updateSources = useSpecsUpdateSources();
  const refresh = useRefreshProjectData();
  // Steps 1 and 2 are forms: ask before leaving one with unsaved changes
  const [dirty, setDirty] = useState(false);

  const requested = searchParams.get("step");
  const step: StepId = STEP_IDS.find((id) => id === requested) ?? "output";
  const label = { output: "Output dataset", sources: "Source datasets", table: "Specification table" }[step];

  return (
    // Forms read best narrow; the table step uses the full width so more columns fit
    <div className={cn("mx-auto grid w-full gap-6", step === "table" ? "max-w-none" : "max-w-4xl")}>
      <AppBreadcrumbs
        items={specCrumbs(version.spec, { label: `v${version.number}`, href: versionHref(version) }, { label })}
      />
      <PageHeader
        eyebrow={<VersionEyebrow version={version} />}
        title={<span className="font-mono">{version.label}</span>}
        description="Each step is saved when you continue. Someone else's save is never overwritten: you'll be asked to reload."
      />
      {!version.permissions.includes("edit") ? (
        <NotAllowed
          title="This version can't be edited"
          text={
            version.spec.permissions.includes("edit")
              ? "Only drafts can change. Its content stays as it was reviewed."
              : "Only the specification's owners and editors can change it."
          }
          backHref={`/specs/${version.spec.id}`}
        />
      ) : (
        <>
          <Stepper steps={wizardSteps(version, step)} />
          <UnsavedChangesGuard when={dirty && step !== "table"} />
          {step === "output" ? (
            <OutputStepForm
              onDirtyChange={setDirty}
              // A fresh form whenever a newer revision loads
              key={`output-${version.revision}`}
              defaultValues={outputToForm(version.output)}
              submitLabel="Save and continue"
              back={{ href: versionHref(version), label: "Cancel" }}
              onSubmit={async (values) => {
                try {
                  await updateOutput.mutateAsync({
                    specId: version.spec.id,
                    number: version.number,
                    data: { output: values, revision: version.revision },
                  });
                } catch (error) {
                  throw withFormPaths(error);
                }
                await refresh();
                router.push(stepHref(version, "sources"));
              }}
            />
          ) : step === "sources" ? (
            <SourcesStepForm
              onDirtyChange={setDirty}
              key={`sources-${version.revision}`}
              defaultValues={sourcesToForm(version.sources)}
              submitLabel="Save and continue"
              back={{ href: stepHref(version, "output"), label: "Back" }}
              onSubmit={async (values) => {
                await updateSources.mutateAsync({
                  specId: version.spec.id,
                  number: version.number,
                  data: { sources: values.sources, revision: version.revision },
                });
                await refresh();
                router.push(stepHref(version, "table"));
              }}
            />
          ) : (
            <TableStep version={version} backHref={stepHref(version, "sources")} finishHref={versionHref(version)} />
          )}
        </>
      )}
    </div>
  );
}
