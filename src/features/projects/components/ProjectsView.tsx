"use client";

import { keepPreviousData } from "@tanstack/react-query";
import { Archive, ExternalLink, FolderKanban, FolderPlus, Pencil, Search, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useProjectsDeleteProject, useProjectsListProjects } from "@/api/generated/endpoints/projects/projects";
import type { ProjectRead, ProjectStatus } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { RowActionsMenu } from "@/components/shared/data-table/RowActionsMenu";
import {
  ClickableTableRow,
  DataTableFrame,
  ROW_LINK_CLASS,
  SkeletonRows,
} from "@/components/shared/data-table/DataTable";
import { SortableTableHead } from "@/components/shared/data-table/SortableTableHead";
import { TablePagination } from "@/components/shared/data-table/TablePagination";
import { useUrlSort } from "@/components/shared/data-table/useUrlSort";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterTabs } from "@/components/shared/FilterTabs";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShareDialog } from "@/features/sharing/components/ShareDialog";
import { RoleBadge } from "@/features/specs/components/Badges";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDate } from "@/lib/format";
import { useRefreshProjectData } from "../hooks/useRefreshProjectData";
import { PROJECT_STATUS_ORDER, PROJECT_STATUSES } from "../status";
import { CreateProjectDialog, EditProjectDialog } from "./ProjectFormDialog";
import { ProjectStatusToggle } from "./ProjectStatusToggle";

const PAGE_SIZE = 20;

/** Columns the API can sort by, with the direction used when a column is first clicked. */
const SORTS = { code: "asc", updatedAt: "desc" } as const;

/** Cell classes per column; header, rows and skeleton share them so columns hide together. */
const COLUMNS = {
  project: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  compound: "hidden md:table-cell",
  studies: "hidden text-right sm:table-cell",
  status: "hidden sm:table-cell",
  role: "hidden lg:table-cell",
  updated: "hidden sm:table-cell",
  actions: "w-12 pr-4 text-right",
};

/**
 * /projects: every project you can see, as a sortable table with search, a status filter and
 * paging (all kept in the URL). The owner changes a project's status from its badge.
 */
export function ProjectsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const statusParam = searchParams.get("status");
  const status = PROJECT_STATUS_ORDER.find((value) => value === statusParam) ?? "all";
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "updatedAt");

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebouncedValue(search.trim());

  const filterStatus = (value: ProjectStatus | "all") => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "all") next.delete("status");
    else next.set("status", value);
    next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const goToPage = (target: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (target > 1) next.set("page", String(target));
    else next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  // Push the debounced search into the URL (back to page 1), so the view can be shared
  useEffect(() => {
    if (debouncedSearch === q) return;
    const next = new URLSearchParams(searchParams.toString());
    if (debouncedSearch) next.set("q", debouncedSearch);
    else next.delete("q");
    next.delete("page");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [debouncedSearch, q, pathname, router, searchParams]);

  const projects = useProjectsListProjects(
    {
      searchTerm: q || undefined,
      page,
      limit: PAGE_SIZE,
      sortBy,
      sortOrder,
      status: status === "all" ? undefined : status,
    },
    { query: { placeholderData: keepPreviousData } },
  );

  // Edit and delete dialogs live outside the table, so clicks inside them never reach a row
  const [editing, setEditing] = useState<ProjectRead | null>(null);
  const [deleting, setDeleting] = useState<ProjectRead | null>(null);
  const [sharing, setSharing] = useState<ProjectRead | null>(null);
  const remove = useProjectsDeleteProject();
  const refresh = useRefreshProjectData();

  const newProjectButton = (
    <Button>
      <FolderPlus aria-hidden />
      New project
    </Button>
  );

  const header = (
    <TableHeader className="bg-muted/40">
      <TableRow className="hover:bg-transparent">
        <SortableTableHead label="Project" sortKey="code" className="pl-4" {...sortProps} />
        <TableHead className={`${COLUMNS.compound} text-muted-foreground`}>Compound</TableHead>
        <TableHead className={`${COLUMNS.studies} text-muted-foreground`}>Studies</TableHead>
        <TableHead className={`${COLUMNS.status} text-muted-foreground`}>Status</TableHead>
        <TableHead className={`${COLUMNS.role} text-muted-foreground`}>Your role</TableHead>
        <SortableTableHead label="Updated" sortKey="updatedAt" className={COLUMNS.updated} {...sortProps} />
        <TableHead className={COLUMNS.actions}>
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs items={[{ label: "Projects" }]} />
      <PageHeader
        title="Projects"
        description="Each project holds the studies of one compound or program, and their specifications."
        actions={<CreateProjectDialog trigger={newProjectButton} />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by code, title or compound"
            aria-label="Search projects"
            className="pl-8"
          />
        </div>
        <FilterTabs
          label="Show projects"
          value={status}
          onChange={filterStatus}
          className="w-full sm:w-auto"
          tabs={[
            { value: "all", label: "All" },
            ...PROJECT_STATUS_ORDER.map((value) => ({ value, label: PROJECT_STATUSES[value].label })),
          ]}
        />
      </div>

      {projects.isError ? (
        <LoadError
          error={projects.error}
          thing="project list"
          backHref="/dashboard"
          backLabel="Go to the dashboard"
          onRetry={() => void projects.refetch()}
        />
      ) : projects.isSuccess && projects.data.data.length === 0 ? (
        q || status !== "all" ? (
          <EmptyState
            icon={Search}
            title={
              q
                ? `No projects match “${q}”`
                : `No ${PROJECT_STATUSES[status === "all" ? "ongoing" : status].label.toLowerCase()} projects`
            }
            text={q ? "Try another code, title or compound." : "Try another status."}
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  filterStatus("all");
                }}
              >
                Show all projects
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            text="Create a project for a compound or program, then add its studies and specifications."
            action={<CreateProjectDialog trigger={newProjectButton} />}
          />
        )
      ) : (
        <DataTableFrame>
          <Table aria-busy={projects.isFetching} aria-label="Projects">
            {header}
            <TableBody>
              {projects.isPending ? (
                <SkeletonRows count={5} cells={Object.values(COLUMNS)} />
              ) : (
                projects.data.data.map((project) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    onOpen={() => router.push(`/projects/${project.id}`)}
                    onEdit={() => setEditing(project)}
                    onShare={() => setSharing(project)}
                    onDelete={() => setDeleting(project)}
                  />
                ))
              )}
            </TableBody>
          </Table>
          {projects.isSuccess && (
            <TablePagination
              meta={projects.data.meta}
              noun={projects.data.meta.total === 1 ? "project" : "projects"}
              onPageChange={goToPage}
            />
          )}
        </DataTableFrame>
      )}

      {editing && (
        <EditProjectDialog
          project={editing}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
        />
      )}
      {sharing && (
        <ShareDialog
          place="projects"
          placeId={sharing.id}
          placeLabel={`project ${sharing.code}`}
          afterLeaveHref="/projects"
          canShare={sharing.permissions.includes("share")}
          open
          onOpenChange={(open) => {
            if (!open) setSharing(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmDeleteDialog
          thing={`project ${deleting.code}`}
          consequence="Its studies, specifications and their versions are deleted too. This can't be undone from the app."
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null);
          }}
          onConfirm={async () => {
            await remove.mutateAsync({ projectId: deleting.id });
            toast.success(`Project ${deleting.code} deleted`);
            await refresh();
          }}
        />
      )}
    </div>
  );
}

type ProjectRowProps = {
  project: ProjectRead;
  onOpen: () => void;
  onEdit: () => void;
  onShare: () => void;
  onDelete: () => void;
};

function ProjectRow({ project, onOpen, onEdit, onShare, onDelete }: ProjectRowProps) {
  const can = (permission: string) => project.permissions.includes(permission);
  const studies = `${project.studyCount} ${project.studyCount === 1 ? "study" : "studies"}`;

  return (
    <ClickableTableRow onOpen={onOpen}>
      <TableCell className={COLUMNS.project}>
        <div className="grid min-w-0 gap-0.5">
          <Link href={`/projects/${project.id}`} className={ROW_LINK_CLASS}>
            {project.code}
          </Link>
          {project.title && <span className="truncate text-muted-foreground">{project.title}</span>}
          <span className="truncate text-xs text-muted-foreground tabular-nums sm:hidden">
            {[project.compound, studies, `Updated ${formatDate(project.updatedAt)}`].filter(Boolean).join(" · ")}
          </span>
        </div>
      </TableCell>
      <TableCell className={`${COLUMNS.compound} max-w-48 truncate text-muted-foreground`}>
        {project.compound ?? <span aria-label="No compound">—</span>}
      </TableCell>
      <TableCell className={`${COLUMNS.studies} tabular-nums`}>{project.studyCount}</TableCell>
      <TableCell className={COLUMNS.status}>
        <ProjectStatusToggle project={project} canChange={project.myRole === "owner"} />
      </TableCell>
      <TableCell className={COLUMNS.role}>
        <RoleBadge role={project.myRole} innerAccess={project.innerAccess} />
      </TableCell>
      <TableCell className={`${COLUMNS.updated} text-muted-foreground tabular-nums`}>
        {formatDate(project.updatedAt)}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        <RowActionsMenu label={`Actions for ${project.code}`}>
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
          {/* Owners share; other members see who has access (as the page's button) */}
          {can("view") && (
            <DropdownMenuItem onSelect={onShare}>
              <Users aria-hidden />
              {can("share") ? "Share" : "People"}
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
