"use client";

import { Archive, Copy, ExternalLink, FilePlus2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useSpecsDeleteSpec, useSpecsListSpecs } from "@/api/generated/endpoints/specs/specs";
import type { SpecSummary, StudyRead } from "@/api/generated/models";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { formatDate } from "@/lib/format";
import { DATASET_TYPES, NOT_STARTED, VERSION_STATUSES } from "../labels";
import { RoleBadge, SpecStatusBadge } from "./Badges";
import { CreateSpecDialog, RenameSpecDialog } from "./SpecFormDialog";

const SORTS = { identifier: "asc", status: "asc", updatedAt: "desc" } as const;

const SORT_VALUE: Record<keyof typeof SORTS, (spec: SpecSummary) => string> = {
  identifier: (spec) => spec.identifier,
  status: (spec) => (spec.currentStatus ? VERSION_STATUSES[spec.currentStatus].label : NOT_STARTED),
  updatedAt: (spec) => spec.updatedAt,
};

/** Cell classes per column; header, rows and skeleton share them so columns hide together. */
const COLUMNS = {
  spec: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  type: "hidden md:table-cell",
  status: "hidden sm:table-cell",
  role: "hidden lg:table-cell",
  updated: "hidden sm:table-cell",
  actions: "w-12 pr-4 text-right",
};

/** The study page's "Specifications" section: a sortable table with row actions. */
export function SpecsTable({ study }: { study: StudyRead }) {
  const router = useRouter();
  const specs = useSpecsListSpecs(study.id);
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "identifier");
  const canCreate = study.permissions.includes("edit");

  const [renaming, setRenaming] = useState<SpecSummary | null>(null);
  const [deleting, setDeleting] = useState<SpecSummary | null>(null);
  const remove = useSpecsDeleteSpec();
  const refresh = useRefreshProjectData();

  // Only offered once the list has loaded: the dialog greys out types this study already has
  const createDialog = specs.isSuccess ? (
    <CreateSpecDialog
      studyId={study.id}
      studyNumber={study.number}
      existingTypes={specs.data.map((spec) => spec.datasetType)}
      trigger={
        <Button>
          <FilePlus2 aria-hidden />
          New specification
        </Button>
      }
    />
  ) : null;

  const rows = specs.isSuccess ? sortRows(specs.data, SORT_VALUE[sortBy], sortOrder) : [];

  return (
    <section className="grid gap-4" aria-labelledby="specs-heading">
      <SectionHeader id="specs-heading" title="Specifications" actions={canCreate ? createDialog : undefined} />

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
              ? "Create one specification per dataset type, e.g. PopPK or exposure–response."
              : "Specifications created for this study will appear here."
          }
          action={canCreate ? createDialog : undefined}
        />
      ) : (
        <DataTableFrame>
          <Table aria-label={`Specifications for study ${study.number}`} aria-busy={specs.isFetching}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <SortableTableHead label="Specification" sortKey="identifier" className="pl-4" {...sortProps} />
                <TableHead className={`${COLUMNS.type} text-muted-foreground`}>Dataset type</TableHead>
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
                rows.map((spec) => (
                  <SpecTableRow
                    key={spec.id}
                    spec={spec}
                    onOpen={() => router.push(`/specs/${spec.id}`)}
                    onRename={() => setRenaming(spec)}
                    onDelete={() => setDeleting(spec)}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </DataTableFrame>
      )}

      {renaming && (
        <RenameSpecDialog spec={renaming} open onOpenChange={(open) => !open && setRenaming(null)} />
      )}
      {deleting && (
        <ConfirmDeleteDialog
          thing={deleting.identifier}
          consequence="All its versions are deleted too. This can't be undone from the app."
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          onConfirm={async () => {
            await remove.mutateAsync({ specId: deleting.id });
            toast.success(`${deleting.identifier} deleted`);
            await refresh();
          }}
        />
      )}
    </section>
  );
}

type SpecTableRowProps = { spec: SpecSummary; onOpen: () => void; onRename: () => void; onDelete: () => void };

function SpecTableRow({ spec, onOpen, onRename, onDelete }: SpecTableRowProps) {
  const can = (permission: string) => spec.permissions.includes(permission);

  return (
    <ClickableTableRow onOpen={onOpen}>
      <TableCell className={COLUMNS.spec}>
        <div className="grid min-w-0 gap-0.5">
          <Link href={`/specs/${spec.id}`} className={`${ROW_LINK_CLASS} font-mono`}>
            {spec.versionLabel}
          </Link>
          {spec.customName && <span className="truncate text-muted-foreground">{spec.customName}</span>}
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:hidden">
            <SpecStatusBadge status={spec.currentStatus} />
            <span className="truncate tabular-nums">
              {DATASET_TYPES[spec.datasetType].label} · Updated {formatDate(spec.updatedAt)}
            </span>
          </span>
        </div>
      </TableCell>
      <TableCell className={`${COLUMNS.type} text-muted-foreground`}>{DATASET_TYPES[spec.datasetType].label}</TableCell>
      <TableCell className={COLUMNS.status}>
        <SpecStatusBadge status={spec.currentStatus} />
      </TableCell>
      <TableCell className={COLUMNS.role}>
        <RoleBadge role={spec.myRole} />
      </TableCell>
      <TableCell className={`${COLUMNS.updated} text-muted-foreground tabular-nums`}>
        {formatDate(spec.updatedAt)}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        <RowActionsMenu label={`Actions for ${spec.identifier}`}>
          <DropdownMenuItem onSelect={onOpen}>
            <ExternalLink aria-hidden />
            Open
          </DropdownMenuItem>
          {can("edit") && (
            <DropdownMenuItem onSelect={onRename}>
              <Pencil aria-hidden />
              Rename
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled>
            <Copy aria-hidden />
            Copy to another study
            <Badge variant="secondary" className="ml-auto">
              Soon
            </Badge>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <Archive aria-hidden />
            Archive
            <Badge variant="secondary" className="ml-auto">
              Soon
            </Badge>
          </DropdownMenuItem>
          {can("delete") && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash2 aria-hidden />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </RowActionsMenu>
      </TableCell>
    </ClickableTableRow>
  );
}
