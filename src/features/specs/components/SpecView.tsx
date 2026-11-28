"use client";

import { Briefcase, ExternalLink, FilePlus2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  useSpecsDeleteSpec,
  useSpecsDeleteVersion,
  useSpecsGetSpec,
  useSpecsStartNextVersion,
} from "@/api/generated/endpoints/specs/specs";
import type { SpecRead, SpecVersionSummary } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { ClickableTableRow, DataTableFrame, ROW_LINK_CLASS } from "@/components/shared/data-table/DataTable";
import { RowActionsMenu } from "@/components/shared/data-table/RowActionsMenu";
import { SortableTableHead } from "@/components/shared/data-table/SortableTableHead";
import { sortRows, useUrlSort } from "@/components/shared/data-table/useUrlSort";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProjectCompletedNotice } from "@/features/projects/components/ProjectStatusToggle";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/features/sharing/components/ShareDialog";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDate } from "@/lib/format";
import { DATASET_TYPES } from "../labels";
import { RoleBadge, SpecStatusBadge } from "./Badges";
import { ExportMenuItems } from "./ExportMenu";
import { RenameSpecDialog } from "./SpecFormDialog";

/** Versions whose basics can still change (mirrors EDITABLE_STATUSES in the API). */
const EDITABLE = new Set(["draft", "changes_requested"]);

/** /specs/[specId]: a specification's header and its versions. */
export function SpecView() {
  const { specId } = useParams<{ specId: string }>();
  const spec = useSpecsGetSpec(specId);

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
  return <SpecDetails spec={spec.data} />;
}

function SpecDetails({ spec }: { spec: SpecRead }) {
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const remove = useSpecsDeleteSpec();
  const can = (permission: string) => spec.permissions.includes(permission);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs
        items={[
          { label: "Projects", href: "/projects" },
          { label: spec.project.code, href: `/projects/${spec.project.id}` },
          { label: spec.study.number, href: `/studies/${spec.study.id}` },
          { label: spec.identifier },
        ]}
      />
      <PageHeader
        eyebrow={
          <>
            <span>{DATASET_TYPES[spec.datasetType].label} specification</span>
            <SpecStatusBadge status={spec.currentStatus} />
            <RoleBadge role={spec.myRole} />
          </>
        }
        title={<span className="font-mono">{spec.identifier}</span>}
        description={spec.customName}
        actions={
          <>
            <ShareButton
              place="specs"
              placeId={spec.id}
              placeLabel={spec.identifier}
              inheritedNote={`People with access to project ${spec.project.code} or study ${spec.study.number} also have access to this specification.`}
              afterLeaveHref={`/studies/${spec.study.id}`}
              permissions={spec.permissions}
            />
            {can("edit") && (
              <RenameSpecDialog
                spec={spec}
                trigger={
                  <Button variant="outline" className={ACTION_TINTS.edit}>
                    <Pencil aria-hidden />
                    Rename
                  </Button>
                }
              />
            )}
            {can("delete") && (
              <ConfirmDeleteDialog
                thing={spec.identifier}
                consequence="All its versions are deleted too. This can't be undone from the app."
                onConfirm={async () => {
                  await remove.mutateAsync({ specId: spec.id });
                  toast.success(`${spec.identifier} deleted`);
                  router.push(`/studies/${spec.study.id}`);
                  await refresh();
                }}
                trigger={
                  <Button variant="ghost" className="text-destructive hover:text-destructive">
                    <Trash2 aria-hidden />
                    Delete
                  </Button>
                }
              />
            )}
          </>
        }
      />
      <ProjectCompletedNotice project={spec.project} />
      <VersionsTable spec={spec} />
    </div>
  );
}

const SORTS = { number: "desc", updatedAt: "desc" } as const;

/** Cell classes per column; header and rows share them so columns hide together. */
const COLUMNS = {
  version: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  dataset: "hidden md:table-cell",
  sources: "hidden text-right sm:table-cell",
  status: "hidden sm:table-cell",
  createdBy: "hidden lg:table-cell",
  updated: "hidden sm:table-cell",
  actions: "w-12 pr-4 text-right",
};

function VersionsTable({ spec }: { spec: SpecRead }) {
  const router = useRouter();
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "number");
  const canEdit = spec.permissions.includes("edit");
  const canDelete = spec.permissions.includes("delete");
  const first = spec.versions.length === 0;
  const startNext = useSpecsStartNextVersion();
  const refresh = useRefreshProjectData();

  const createButton = (
    <Button asChild>
      <Link href={`/specs/${spec.id}/versions/new`}>
        <FilePlus2 aria-hidden />
        Create specification
      </Link>
    </Button>
  );
  // After v1: a draft copy of the latest version, once that is approved; until then disabled with the reason
  const newVersionButton = (
    <Button
      variant="outline"
      disabled={Boolean(spec.newVersionBlocked) || startNext.isPending}
      title={spec.newVersionBlocked ?? `Start v${(spec.currentVersion ?? 0) + 1} as a copy of v${spec.currentVersion}`}
      onClick={async () => {
        try {
          const version = await startNext.mutateAsync({ specId: spec.id });
          await refresh();
          toast.success(`${version.label} started as a copy of v${version.number - 1}`);
          router.push(`/specs/${spec.id}/versions/${version.number}`);
        } catch (error) {
          toast.error(getApiErrorMessage(error));
        }
      }}
    >
      <FilePlus2 aria-hidden />
      New version
    </Button>
  );

  if (first) {
    return (
      <section className="grid gap-4" aria-labelledby="versions-heading">
        <SectionHeader id="versions-heading" title="Versions" />
        <EmptyState
          icon={FilePlus2}
          title="This specification hasn't been created yet"
          text={
            canEdit
              ? "Set it up step by step: the output dataset first (saved as the v1 draft), then its source datasets and the specification table."
              : "Its owners and editors haven't created the first version yet."
          }
          action={canEdit ? createButton : undefined}
        />
      </section>
    );
  }

  const rows = sortRows(spec.versions, (version) => version[sortBy], sortOrder);

  return (
    <section className="grid gap-4" aria-labelledby="versions-heading">
      <SectionHeader
        id="versions-heading"
        title="Versions"
        description={canEdit ? (spec.newVersionBlocked ?? undefined) : undefined}
        actions={canEdit ? newVersionButton : undefined}
      />
      <DataTableFrame>
        <Table aria-label={`Versions of ${spec.identifier}`}>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              <SortableTableHead label="Version" sortKey="number" className="pl-4" {...sortProps} />
              <TableHead className={`${COLUMNS.dataset} text-muted-foreground`}>Output dataset</TableHead>
              <TableHead className={`${COLUMNS.sources} text-muted-foreground`}>Sources</TableHead>
              <TableHead className={`${COLUMNS.status} text-muted-foreground`}>Status</TableHead>
              <TableHead className={`${COLUMNS.createdBy} text-muted-foreground`}>Created by</TableHead>
              <SortableTableHead label="Updated" sortKey="updatedAt" className={COLUMNS.updated} {...sortProps} />
              <TableHead className={COLUMNS.actions}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((version) => (
              <VersionRow
                key={version.number}
                specId={spec.id}
                version={version}
                canEdit={canEdit && EDITABLE.has(version.status)}
                canExport={spec.permissions.includes("export")}
                // Only the latest version, while it isn't approved or in review
                canDelete={canDelete && version.number === spec.currentVersion && EDITABLE.has(version.status)}
                onOpen={() => router.push(`/specs/${spec.id}/versions/${version.number}`)}
              />
            ))}
          </TableBody>
        </Table>
      </DataTableFrame>
    </section>
  );
}

type VersionRowProps = {
  specId: string;
  version: SpecVersionSummary;
  canEdit: boolean;
  canExport: boolean;
  canDelete: boolean;
  onOpen: () => void;
};

function VersionRow({ specId, version, canEdit, canExport, canDelete, onOpen }: VersionRowProps) {
  const router = useRouter();
  const remove = useSpecsDeleteVersion();
  const refresh = useRefreshProjectData();
  const [deleting, setDeleting] = useState(false);
  const href = `/specs/${specId}/versions/${version.number}`;
  const dataset = version.datasetName ? [version.datasetName, version.datasetFormat].filter(Boolean).join(" · ") : null;
  const sources = `${version.sourceCount} ${version.sourceCount === 1 ? "source" : "sources"}`;
  // The first setup step not done yet (sources, then the table's columns)
  const todoStep =
    version.sourceCount === 0 ? "sources" : version.columnCount === 0 || version.rowCount === 0 ? "table" : null;
  const incomplete = todoStep !== null;

  return (
    <ClickableTableRow onOpen={onOpen}>
      <TableCell className={COLUMNS.version}>
        <div className="grid min-w-0 gap-0.5">
          <Link href={href} className={`${ROW_LINK_CLASS} font-mono`}>
            {version.label}
          </Link>
          {version.changeNote && (
            <span className="truncate text-xs text-muted-foreground" title={version.changeNote}>
              {version.changeNote}
            </span>
          )}
          {dataset && <span className="truncate font-mono text-xs text-muted-foreground md:hidden">{dataset}</span>}
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:hidden">
            <SpecStatusBadge status={version.status} />
            <span className="truncate tabular-nums">
              {sources} · Updated {formatDate(version.updatedAt)}
            </span>
          </span>
        </div>
      </TableCell>
      <TableCell className={COLUMNS.dataset}>
        {version.datasetName ? (
          <div className="grid gap-0.5">
            <span className="font-mono">{version.datasetName}</span>
            {version.datasetFormat && <span className="text-xs text-muted-foreground">{version.datasetFormat}</span>}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className={`${COLUMNS.sources} tabular-nums`}>
        {incomplete ? <span className="text-muted-foreground">None yet</span> : version.sourceCount}
      </TableCell>
      <TableCell className={COLUMNS.status}>
        <SpecStatusBadge status={version.status} />
      </TableCell>
      <TableCell className={`${COLUMNS.createdBy} text-muted-foreground`}>{version.createdBy ?? "—"}</TableCell>
      <TableCell className={`${COLUMNS.updated} text-muted-foreground tabular-nums`}>
        {formatDate(version.updatedAt)}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        <RowActionsMenu label={`Actions for ${version.label}`}>
          <DropdownMenuItem onSelect={onOpen}>
            <ExternalLink aria-hidden />
            Open
          </DropdownMenuItem>
          {version.status === "approved" && (
            <DropdownMenuItem onSelect={() => router.push(`${href}/workspace`)}>
              <Briefcase aria-hidden />
              Workspace
            </DropdownMenuItem>
          )}
          {canEdit && (
            <DropdownMenuItem onSelect={() => router.push(`${href}/edit?step=${todoStep ?? "output"}`)}>
              <Pencil aria-hidden />
              {incomplete ? "Continue setup" : "Edit"}
            </DropdownMenuItem>
          )}
          {canExport && (
            <>
              <DropdownMenuSeparator />
              <ExportMenuItems specId={specId} version={version} />
            </>
          )}
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                <Trash2 aria-hidden />
                Delete version
              </DropdownMenuItem>
            </>
          )}
        </RowActionsMenu>
        {deleting && (
          <ConfirmDeleteDialog
            thing={version.label}
            consequence={
              version.number > 1
                ? `Everything in this draft is deleted, and v${version.number - 1} becomes the current version again.`
                : "Everything in this draft is deleted, and the specification goes back to not being created yet."
            }
            open
            onOpenChange={(next) => !next && setDeleting(false)}
            onConfirm={async () => {
              try {
                await remove.mutateAsync({ specId, number: version.number });
              } catch (error) {
                toast.error(getApiErrorMessage(error));
                return;
              }
              await refresh();
              toast.success(`${version.label} deleted`);
            }}
          />
        )}
      </TableCell>
    </ClickableTableRow>
  );
}
