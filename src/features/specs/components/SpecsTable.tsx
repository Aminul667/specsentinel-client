"use client";

import { Briefcase, ExternalLink, FilePlus2, FileStack, GitCompareArrows, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useSpecsDeleteSpec, useSpecsDeleteVersion, useSpecsListSpecs } from "@/api/generated/endpoints/specs/specs";
import type { SpecVersionSummary, StudyRead } from "@/api/generated/models";
import {
  ClickableTableRow,
  DataTableFrame,
  ROW_LINK_CLASS,
  SkeletonRows,
} from "@/components/shared/data-table/DataTable";
import { RowActionsMenu } from "@/components/shared/data-table/RowActionsMenu";
import { SortableTableHead } from "@/components/shared/data-table/SortableTableHead";
import { sortRows, useUrlSort } from "@/components/shared/data-table/useUrlSort";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDate } from "@/lib/format";
import { NOT_STARTED, VERSION_STATUSES } from "../labels";
import {
  comparePath,
  createPath,
  EDITABLE_STATUSES,
  openPath,
  setupStep,
  type SpecTableRow,
  specTableRows,
  versionPath,
} from "../versionLinks";
import { RoleBadge, SpecStatusBadge } from "./Badges";
import { ExportMenuItems } from "./ExportMenu";
import { NewVersionDialog } from "./NewVersionDialog";
import { CreateSpecDialog } from "./SpecFormDialog";

const SORTS = { label: "asc", status: "asc", updatedAt: "desc" } as const;

const SORT_VALUE: Record<keyof typeof SORTS, (row: SpecTableRow) => string> = {
  label: (row) => row.label,
  status: (row) => (row.status ? VERSION_STATUSES[row.status].label : NOT_STARTED),
  updatedAt: (row) => row.updatedAt,
};

/** Cell classes per column; header, rows and skeleton share them so columns hide together. */
const COLUMNS = {
  spec: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  dataset: "hidden md:table-cell",
  status: "hidden sm:table-cell",
  role: "hidden lg:table-cell",
  updated: "hidden sm:table-cell",
  actions: "w-12 pr-4 text-right",
};

/**
 * The study page's "Specifications" section: every version of every specification as its own row
 * (spec-1001-v1, spec-1001-v2…), with "New specification" and "New version".
 */
export function SpecsTable({ study }: { study: StudyRead }) {
  const router = useRouter();
  const specs = useSpecsListSpecs(study.id);
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "label");
  const canCreate = study.permissions.includes("edit");
  const [newVersion, setNewVersion] = useState(false);

  const createDialog = (
    <CreateSpecDialog
      studyId={study.id}
      studyNumber={study.number}
      trigger={
        <Button>
          <FilePlus2 aria-hidden />
          New specification
        </Button>
      }
    />
  );
  const noSpecs = !specs.isSuccess || specs.data.length === 0;
  const actions = canCreate ? (
    <>
      <Button
        variant="tint"
        className="btn-new-version"
        disabled={noSpecs}
        title={noSpecs ? "Create a specification first" : undefined}
        onClick={() => setNewVersion(true)}
      >
        <FileStack aria-hidden />
        New version
      </Button>
      {createDialog}
    </>
  ) : undefined;

  const rows = specs.isSuccess ? sortRows(specTableRows(specs.data), SORT_VALUE[sortBy], sortOrder) : [];

  return (
    <section className="grid gap-4" aria-labelledby="specs-heading">
      <SectionHeader id="specs-heading" title="Specifications" actions={actions} />

      {specs.isError ? (
        <LoadError
          error={specs.error}
          thing="specification list"
          backHref="/projects"
          backLabel="Back to projects"
          onRetry={() => void specs.refetch()}
        />
      ) : specs.isSuccess && rows.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title="No specifications yet"
          text={
            canCreate
              ? "Create one with a name and a first version number, then set it up step by step."
              : "Specifications created for this study will appear here."
          }
          action={canCreate ? createDialog : undefined}
        />
      ) : (
        <DataTableFrame>
          <Table aria-label={`Specifications for study ${study.number}`} aria-busy={specs.isFetching}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <SortableTableHead label="Specification" sortKey="label" className="pl-4" {...sortProps} />
                <TableHead className={`${COLUMNS.dataset} text-muted-foreground`}>Output dataset</TableHead>
                <SortableTableHead label="Status" sortKey="status" className={COLUMNS.status} {...sortProps} />
                <TableHead className={`${COLUMNS.role} text-muted-foreground`}>Your role</TableHead>
                <SortableTableHead label="Updated" sortKey="updatedAt" className={COLUMNS.updated} {...sortProps} />
                <TableHead className={COLUMNS.actions}>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {specs.isPending ? (
                <SkeletonRows count={2} cells={Object.values(COLUMNS)} />
              ) : (
                rows.map((row) => (
                  <SpecVersionRow key={row.key} row={row} onOpen={() => router.push(openPath(row.spec, row.version))} />
                ))
              )}
            </TableBody>
          </Table>
        </DataTableFrame>
      )}

      {specs.isSuccess && <NewVersionDialog specs={specs.data} open={newVersion} onOpenChange={setNewVersion} />}
    </section>
  );
}

function SpecVersionRow({ row, onOpen }: { row: SpecTableRow; onOpen: () => void }) {
  const { spec, version } = row;
  const can = (permission: string) => spec.permissions.includes(permission);
  const dataset = version?.datasetName
    ? [version.datasetName, version.datasetFormat].filter(Boolean).join(" · ")
    : null;

  return (
    <ClickableTableRow onOpen={onOpen}>
      <TableCell className={COLUMNS.spec}>
        <div className="grid min-w-0 gap-0.5">
          <Link href={openPath(spec, version)} className={`${ROW_LINK_CLASS} font-mono`}>
            {row.label}
          </Link>
          {!version ? (
            <span className="text-xs text-muted-foreground">Setup not started</span>
          ) : (
            version.changeNote && (
              <span className="truncate text-xs text-muted-foreground" title={version.changeNote}>
                {version.changeNote}
              </span>
            )
          )}
          {dataset && <span className="truncate font-mono text-xs text-muted-foreground md:hidden">{dataset}</span>}
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:hidden">
            <SpecStatusBadge status={row.status} />
            <span className="truncate tabular-nums">Updated {formatDate(row.updatedAt)}</span>
          </span>
        </div>
      </TableCell>
      <TableCell className={COLUMNS.dataset}>
        {version?.datasetName ? (
          <div className="grid gap-0.5">
            <span className="font-mono">{version.datasetName}</span>
            {version.datasetFormat && <span className="text-xs text-muted-foreground">{version.datasetFormat}</span>}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className={COLUMNS.status}>
        <SpecStatusBadge status={row.status} />
      </TableCell>
      <TableCell className={COLUMNS.role}>
        <RoleBadge role={spec.myRole} />
      </TableCell>
      <TableCell className={`${COLUMNS.updated} text-muted-foreground tabular-nums`}>
        {formatDate(row.updatedAt)}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        {version ? (
          <VersionActions row={row} version={version} />
        ) : (
          <NotCreatedActions row={row} canEdit={can("edit")} canDelete={can("delete")} />
        )}
      </TableCell>
    </ClickableTableRow>
  );
}

/** A version's row menu: open, workspace, edit or continue setup, compare, export, delete (latest draft). */
function VersionActions({ row, version }: { row: SpecTableRow; version: SpecVersionSummary }) {
  const router = useRouter();
  const remove = useSpecsDeleteVersion();
  const refresh = useRefreshProjectData();
  const [deleting, setDeleting] = useState(false);
  const { spec } = row;
  const href = versionPath(spec.id, version.number);
  const can = (permission: string) => spec.permissions.includes(permission);
  const editable = can("edit") && EDITABLE_STATUSES.has(version.status);
  const todo = setupStep(version);
  // Only the latest version, while it isn't approved or in review
  const canDelete = can("delete") && version.number === spec.currentVersion && EDITABLE_STATUSES.has(version.status);

  return (
    <>
      <RowActionsMenu label={`Actions for ${version.label}`}>
        <DropdownMenuItem onSelect={() => router.push(href)}>
          <ExternalLink aria-hidden />
          Open
        </DropdownMenuItem>
        {version.status === "approved" && (
          <DropdownMenuItem onSelect={() => router.push(`${href}/workspace`)}>
            <Briefcase aria-hidden />
            My workspace
          </DropdownMenuItem>
        )}
        {editable && (
          <DropdownMenuItem onSelect={() => router.push(`${href}/edit?step=${todo ?? "output"}`)}>
            <Pencil aria-hidden />
            {todo ? "Continue setup" : "Edit"}
          </DropdownMenuItem>
        )}
        {version.number > spec.startVersion && (
          <DropdownMenuItem onSelect={() => router.push(comparePath(spec.id, version.number))}>
            <GitCompareArrows aria-hidden />
            Compare with v{version.number - 1}
          </DropdownMenuItem>
        )}
        {can("export") && (
          <>
            <DropdownMenuSeparator />
            <ExportMenuItems specId={spec.id} version={version} />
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
            version.number > spec.startVersion
              ? `Everything in this draft is deleted, and v${version.number - 1} becomes the current version again.`
              : "Everything in this draft is deleted, and the specification goes back to not being set up yet."
          }
          open
          onOpenChange={(next) => !next && setDeleting(false)}
          onConfirm={async () => {
            try {
              await remove.mutateAsync({ specId: spec.id, number: version.number });
            } catch (error) {
              toast.error(getApiErrorMessage(error));
              return;
            }
            await refresh();
            toast.success(`${version.label} deleted`);
          }}
        />
      )}
    </>
  );
}

/** The menu of a specification whose first version isn't created yet: start its setup, or delete it. */
function NotCreatedActions({ row, canEdit, canDelete }: { row: SpecTableRow; canEdit: boolean; canDelete: boolean }) {
  const router = useRouter();
  const remove = useSpecsDeleteSpec();
  const refresh = useRefreshProjectData();
  const [deleting, setDeleting] = useState(false);
  const { spec } = row;
  if (!canEdit && !canDelete) return null;

  return (
    <>
      <RowActionsMenu label={`Actions for ${row.label}`}>
        {canEdit && (
          <DropdownMenuItem onSelect={() => router.push(createPath(spec.id))}>
            <Pencil aria-hidden />
            Start setup
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            {canEdit && <DropdownMenuSeparator />}
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              Delete specification
            </DropdownMenuItem>
          </>
        )}
      </RowActionsMenu>
      {deleting && (
        <ConfirmDeleteDialog
          thing={spec.identifier}
          consequence="It has no versions yet. This can't be undone from the app."
          open
          onOpenChange={(next) => !next && setDeleting(false)}
          onConfirm={async () => {
            await remove.mutateAsync({ specId: spec.id });
            toast.success(`${spec.identifier} deleted`);
            await refresh();
          }}
        />
      )}
    </>
  );
}
