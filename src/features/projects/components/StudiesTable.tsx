"use client";

import { Archive, ExternalLink, FlaskConical, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useStudiesDeleteStudy, useStudiesListStudies } from "@/api/generated/endpoints/studies/studies";
import type { ProjectRead, StudyRead } from "@/api/generated/models";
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
import { RoleBadge } from "@/features/specs/components/Badges";
import { formatDate } from "@/lib/format";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { CreateStudyDialog, EditStudyDialog } from "./StudyFormDialog";

const SORTS = { number: "asc", specCount: "desc", updatedAt: "desc" } as const;

/** Cell classes per column; header, rows and skeleton share them so columns hide together. */
const COLUMNS = {
  study: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  phase: "hidden md:table-cell",
  specs: "hidden text-right sm:table-cell",
  role: "hidden lg:table-cell",
  updated: "hidden sm:table-cell",
  actions: "w-12 pr-4 text-right",
};

/** The project page's "Studies" section: a sortable table with row actions. */
export function StudiesTable({ project }: { project: ProjectRead }) {
  const router = useRouter();
  const studies = useStudiesListStudies(project.id);
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "number");
  const canAdd = project.permissions.includes("edit");

  const [editing, setEditing] = useState<StudyRead | null>(null);
  const [deleting, setDeleting] = useState<StudyRead | null>(null);
  const remove = useStudiesDeleteStudy();
  const refresh = useRefreshProjectData();

  const addDialog = (
    <CreateStudyDialog
      projectId={project.id}
      projectCode={project.code}
      trigger={
        <Button>
          <Plus aria-hidden />
          Add study
        </Button>
      }
    />
  );

  const rows = studies.isSuccess ? sortRows(studies.data, (study) => study[sortBy], sortOrder) : [];

  return (
    <section className="grid gap-4" aria-labelledby="studies-heading">
      <SectionHeader id="studies-heading" title="Studies" actions={canAdd ? addDialog : undefined} />

      {studies.isError ? (
        <LoadError
          error={studies.error}
          thing="study list"
          backHref="/projects"
          backLabel="Back to projects"
          onRetry={() => void studies.refetch()}
        />
      ) : studies.isSuccess && rows.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No studies yet"
          text={
            canAdd
              ? "Add the project's studies, then create a specification for each dataset."
              : "Studies added to this project will appear here."
          }
          action={canAdd ? addDialog : undefined}
        />
      ) : (
        <DataTableFrame>
          <Table aria-label={`Studies in ${project.code}`} aria-busy={studies.isFetching}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <SortableTableHead label="Study" sortKey="number" className="pl-4" {...sortProps} />
                <TableHead className={`${COLUMNS.phase} text-muted-foreground`}>Phase</TableHead>
                <SortableTableHead
                  label="Specifications"
                  sortKey="specCount"
                  align="right"
                  className={COLUMNS.specs}
                  {...sortProps}
                />
                <TableHead className={`${COLUMNS.role} text-muted-foreground`}>Your role</TableHead>
                <SortableTableHead label="Updated" sortKey="updatedAt" className={COLUMNS.updated} {...sortProps} />
                <TableHead className={COLUMNS.actions}>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {studies.isPending ? (
                <SkeletonRows count={3} cells={Object.values(COLUMNS)} />
              ) : (
                rows.map((study) => (
                  <StudyRow
                    key={study.id}
                    study={study}
                    onOpen={() => router.push(`/studies/${study.id}`)}
                    onEdit={() => setEditing(study)}
                    onDelete={() => setDeleting(study)}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </DataTableFrame>
      )}

      {editing && <EditStudyDialog study={editing} open onOpenChange={(open) => !open && setEditing(null)} />}
      {deleting && (
        <ConfirmDeleteDialog
          thing={`study ${deleting.number}`}
          consequence="Its specifications and their versions are deleted too. This can't be undone from the app."
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          onConfirm={async () => {
            await remove.mutateAsync({ studyId: deleting.id });
            toast.success(`Study ${deleting.number} deleted`);
            await refresh();
          }}
        />
      )}
    </section>
  );
}

type StudyRowProps = { study: StudyRead; onOpen: () => void; onEdit: () => void; onDelete: () => void };

function StudyRow({ study, onOpen, onEdit, onDelete }: StudyRowProps) {
  const can = (permission: string) => study.permissions.includes(permission);
  const specs = `${study.specCount} ${study.specCount === 1 ? "specification" : "specifications"}`;

  return (
    <ClickableTableRow onOpen={onOpen}>
      <TableCell className={COLUMNS.study}>
        <div className="grid min-w-0 gap-0.5">
          <Link href={`/studies/${study.id}`} className={`${ROW_LINK_CLASS} tabular-nums`}>
            Study {study.number}
          </Link>
          {study.title && <span className="truncate text-muted-foreground">{study.title}</span>}
          <span className="truncate text-xs text-muted-foreground tabular-nums sm:hidden">
            {[study.phase, specs, `Updated ${formatDate(study.updatedAt)}`].filter(Boolean).join(" · ")}
          </span>
        </div>
      </TableCell>
      <TableCell className={`${COLUMNS.phase} text-muted-foreground`}>
        {study.phase ?? <span aria-label="No phase">—</span>}
      </TableCell>
      <TableCell className={`${COLUMNS.specs} tabular-nums`}>{study.specCount}</TableCell>
      <TableCell className={COLUMNS.role}>
        <RoleBadge role={study.myRole} innerAccess={study.innerAccess} level="study" />
      </TableCell>
      <TableCell className={`${COLUMNS.updated} text-muted-foreground tabular-nums`}>
        {formatDate(study.updatedAt)}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        <RowActionsMenu label={`Actions for study ${study.number}`}>
          <DropdownMenuItem onSelect={onOpen}>
            <ExternalLink aria-hidden />
            Open
          </DropdownMenuItem>
          {can("edit") && (
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
          )}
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
