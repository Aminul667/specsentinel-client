"use client";

import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { MailCheck, Search, ShieldCheck, ShieldOff, UserCog, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  getAdminGetStatsQueryKey,
  getAdminListUsersQueryKey,
  useAdminListUsers,
  useAdminResendUserVerification,
  useAdminSetUserRole,
  useAdminSetUserStatus,
} from "@/api/generated/endpoints/admin/admin";
import type { CurrentUser, PlatformRole, UserRead, UserStatus } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTableFrame, SkeletonRows } from "@/components/shared/data-table/DataTable";
import { RowActionsMenu } from "@/components/shared/data-table/RowActionsMenu";
import { SearchBox } from "@/components/shared/data-table/SearchBox";
import { SortableTableHead } from "@/components/shared/data-table/SortableTableHead";
import { TablePagination } from "@/components/shared/data-table/TablePagination";
import { useUrlList } from "@/components/shared/data-table/useUrlList";
import { useUrlSort } from "@/components/shared/data-table/useUrlSort";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterTabs } from "@/components/shared/FilterTabs";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMe } from "@/features/auth/hooks/useMe";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDate } from "@/lib/format";
import { PLATFORM_ROLE_ORDER, PLATFORM_ROLES, userActions } from "../users";
import { RequirePermission } from "./RequirePermission";

const PAGE_SIZE = 20;
const SORTS = { name: "asc", createdAt: "desc" } as const;
const STATUSES: UserStatus[] = ["active", "blocked"];

/** Cell classes per column; header, rows and skeleton share them so columns hide together. */
const COLUMNS = {
  user: "w-full max-w-0 py-3 pl-4 whitespace-normal",
  role: "hidden sm:table-cell",
  status: "hidden sm:table-cell",
  verified: "hidden md:table-cell",
  joined: "hidden md:table-cell",
  lastSignIn: "hidden lg:table-cell",
  actions: "w-12 pr-4 text-right",
};

/** /admin/users: every account, for admins (users:manage). */
export function AdminUsersView() {
  return (
    <RequirePermission permission="users:manage">
      <UsersTable />
    </RequirePermission>
  );
}

function UsersTable() {
  const me = useMe().data;
  const { q, page, search, setSearch, filter, setFilter, goToPage, reset } = useUrlList();
  const status = STATUSES.find((value) => value === filter("status")) ?? "all";
  const role = PLATFORM_ROLE_ORDER.find((value) => value === filter("role")) ?? "all";
  const { sortBy, sortOrder, sortProps } = useUrlSort(SORTS, "createdAt");
  const [blocking, setBlocking] = useState<UserRead | null>(null);

  const users = useAdminListUsers(
    {
      searchTerm: q || undefined,
      page,
      limit: PAGE_SIZE,
      sortBy,
      sortOrder,
      status: status === "all" ? undefined : status,
      role: role === "all" ? undefined : role,
    },
    { query: { placeholderData: keepPreviousData } },
  );
  const filtered = Boolean(q) || status !== "all" || role !== "all";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs items={[{ label: "Administration" }, { label: "Users" }]} />
      <PageHeader
        title="Users"
        description="Every account: block or unblock, resend a verification email, and (super admins) change roles."
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by name or email" label="Search users" />
        <FilterTabs
          label="Show users"
          value={status}
          onChange={(value) => setFilter("status", value === "all" ? null : value)}
          tabs={[
            { value: "all", label: "All" },
            { value: "active", label: "Active" },
            { value: "blocked", label: "Blocked" },
          ]}
        />
        <FilterTabs
          label="Role"
          value={role}
          onChange={(value) => setFilter("role", value === "all" ? null : value)}
          tabs={[
            { value: "all", label: "All roles" },
            ...PLATFORM_ROLE_ORDER.map((value) => ({ value, label: PLATFORM_ROLES[value].label })),
          ]}
        />
      </div>

      {users.isError ? (
        <LoadError
          error={users.error}
          thing="user list"
          backHref="/dashboard"
          backLabel="Go to the dashboard"
          onRetry={() => void users.refetch()}
        />
      ) : users.isSuccess && users.data.data.length === 0 ? (
        <EmptyState
          icon={filtered ? Search : Users}
          title={filtered ? "No users match" : "No users yet"}
          text={filtered ? "Try another search, status or role." : "Accounts show up here once people sign up."}
          action={
            filtered ? (
              <Button variant="outline" onClick={() => reset("status", "role")}>
                Show all users
              </Button>
            ) : undefined
          }
        />
      ) : (
        <DataTableFrame>
          <Table aria-busy={users.isFetching} aria-label="Users">
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <SortableTableHead label="User" sortKey="name" className="pl-4" {...sortProps} />
                <TableHead className={`${COLUMNS.role} text-muted-foreground`}>Role</TableHead>
                <TableHead className={`${COLUMNS.status} text-muted-foreground`}>Status</TableHead>
                <TableHead className={`${COLUMNS.verified} text-muted-foreground`}>Email</TableHead>
                <SortableTableHead label="Joined" sortKey="createdAt" className={COLUMNS.joined} {...sortProps} />
                <TableHead className={`${COLUMNS.lastSignIn} text-muted-foreground`}>Last sign-in</TableHead>
                <TableHead className={COLUMNS.actions}>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.isPending || !me ? (
                <SkeletonRows count={6} cells={Object.values(COLUMNS)} />
              ) : (
                users.data.data.map((user) => (
                  <UserRow key={user.id} user={user} me={me} onBlock={() => setBlocking(user)} />
                ))
              )}
            </TableBody>
          </Table>
          {users.isSuccess && (
            <TablePagination
              meta={users.data.meta}
              noun={users.data.meta.total === 1 ? "user" : "users"}
              onPageChange={goToPage}
            />
          )}
        </DataTableFrame>
      )}

      {blocking && <BlockDialog user={blocking} onClose={() => setBlocking(null)} />}
    </div>
  );
}

/** After a change: the list and the platform's numbers again. */
function useRefreshUsers() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getAdminGetStatsQueryKey() }),
    ]);
}

function UserRow({ user, me, onBlock }: { user: UserRead; me: CurrentUser; onBlock: () => void }) {
  const can = userActions(me, user);
  const refresh = useRefreshUsers();
  const setStatus = useAdminSetUserStatus();
  const setRole = useAdminSetUserRole();
  const resend = useAdminResendUserVerification();
  const role = PLATFORM_ROLES[user.platformRole];
  const hasActions = can.block || can.unblock || can.resendVerification || can.changeRole;

  const act = async (run: () => Promise<unknown>, done: string) => {
    try {
      await run();
      await refresh();
      toast.success(done);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <TableRow>
      <TableCell className={COLUMNS.user}>
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar user={user} />
          <div className="grid min-w-0">
            <span className="flex items-center gap-1.5 truncate font-medium">
              {user.name}
              {user.id === me.id && <Badge variant="secondary">You</Badge>}
            </span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </div>
        </div>
      </TableCell>
      <TableCell className={COLUMNS.role}>
        <span className="inline-flex items-center gap-1.5 text-sm">
          <role.icon className="size-3.5 text-muted-foreground" aria-hidden />
          {role.label}
        </span>
      </TableCell>
      <TableCell className={COLUMNS.status}>
        {user.status === "blocked" ? (
          <Badge variant="outline" className="border-destructive/40 text-destructive">
            Blocked
          </Badge>
        ) : (
          <Badge variant="outline">Active</Badge>
        )}
      </TableCell>
      <TableCell className={`${COLUMNS.verified} text-sm text-muted-foreground`}>
        {user.emailVerified ? "Verified" : "Not verified"}
      </TableCell>
      <TableCell className={`${COLUMNS.joined} text-muted-foreground tabular-nums`}>
        {formatDate(user.createdAt)}
      </TableCell>
      <TableCell className={`${COLUMNS.lastSignIn} text-muted-foreground tabular-nums`}>
        {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
      </TableCell>
      <TableCell className={COLUMNS.actions}>
        {hasActions && (
          <RowActionsMenu label={`Actions for ${user.name}`}>
            {can.resendVerification && (
              <DropdownMenuItem
                onSelect={() =>
                  void act(() => resend.mutateAsync({ userId: user.id }), `Verification email sent to ${user.email}`)
                }
              >
                <MailCheck aria-hidden />
                Resend verification email
              </DropdownMenuItem>
            )}
            {can.changeRole && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <UserCog aria-hidden />
                  Change role
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup
                    value={user.platformRole}
                    onValueChange={(next) =>
                      void act(
                        () => setRole.mutateAsync({ userId: user.id, data: { role: next as PlatformRole } }),
                        `${user.name} is now ${PLATFORM_ROLES[next as PlatformRole].label.toLowerCase()}`,
                      )
                    }
                  >
                    {PLATFORM_ROLE_ORDER.map((value) => (
                      <DropdownMenuRadioItem key={value} value={value}>
                        {PLATFORM_ROLES[value].label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            {(can.block || can.unblock) && (can.resendVerification || can.changeRole) && <DropdownMenuSeparator />}
            {can.unblock && (
              <DropdownMenuItem
                onSelect={() =>
                  void act(
                    () => setStatus.mutateAsync({ userId: user.id, data: { status: "active" } }),
                    `${user.name} can sign in again`,
                  )
                }
              >
                <ShieldCheck aria-hidden />
                Unblock
              </DropdownMenuItem>
            )}
            {can.block && (
              <DropdownMenuItem variant="destructive" onSelect={onBlock}>
                <ShieldOff aria-hidden />
                Block
              </DropdownMenuItem>
            )}
          </RowActionsMenu>
        )}
      </TableCell>
    </TableRow>
  );
}

/** Blocking signs the person out everywhere and stops them signing in, until unblocked. */
function BlockDialog({ user, onClose }: { user: UserRead; onClose: () => void }) {
  const setStatus = useAdminSetUserStatus();
  const refresh = useRefreshUsers();
  return (
    <ConfirmDialog
      title={`Block ${user.name}?`}
      text={`${user.email} is signed out everywhere and can't sign in until unblocked. Their projects and specifications stay as they are.`}
      confirmLabel={`Block ${user.name}`}
      destructive
      open
      onOpenChange={(open) => !open && onClose()}
      onConfirm={async () => {
        await setStatus.mutateAsync({ userId: user.id, data: { status: "blocked" } });
        await refresh();
        toast.success(`${user.name} is blocked`);
      }}
    />
  );
}
