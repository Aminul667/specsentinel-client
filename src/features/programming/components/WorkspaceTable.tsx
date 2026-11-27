"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  getProgrammingGetMyWorkspaceQueryKey,
  useProgrammingCreateMyGroup,
  useProgrammingDeleteMyGroup,
  useProgrammingUpdateMyGroup,
  useProgrammingUpdateMyMarks,
} from "@/api/generated/endpoints/programming/programming";
import type { MarksUpdate, MyWorkspaceRead, SpecVersionRead } from "@/api/generated/models";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { nextSelection, shared } from "../marks";
import { GroupSection } from "./GroupSection";
import { MarksMenu } from "./MarksMenu";
import { type Mark, MarksTable } from "./MarksTable";
import { TableSection } from "./TableSection";

const NO_MARK: Mark = { status: "todo", color: null, note: null, groupId: null };

/**
 * Your own workspace on an approved version: the full table ("All variables") and, below it, a
 * table per group, each in a collapsible card.
 * Select rows (click, or Shift-click for a range) in any of them and right-click to set their
 * status, colour, note or group. A grouped row stays in the full table too: same row, same
 * marks. Private to you.
 */
export function WorkspaceTable({ version, workspace }: { version: SpecVersionRead; workspace: MyWorkspaceRead }) {
  const queryClient = useQueryClient();
  const updateMarks = useProgrammingUpdateMyMarks();
  const createGroup = useProgrammingCreateMyGroup();
  const updateGroup = useProgrammingUpdateMyGroup();
  const deleteGroup = useProgrammingDeleteMyGroup();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);

  const marks = useMemo(() => new Map(workspace.marks.map((mark) => [mark.rowId, mark])), [workspace.marks]);
  const markOf = (rowId: string): Mark => marks.get(rowId) ?? NO_MARK;
  const groups = new Map(workspace.groups.map((group) => [group.id, group]));
  const numbered = version.rows.map((row, index) => ({ row, number: index + 1 }));
  const where = { specId: version.spec.id, number: version.number };

  /** Show what the API saved; errors are left to the caller (a toast, or under a form's fields). */
  const save = async (call: Promise<MyWorkspaceRead>) =>
    queryClient.setQueryData(getProgrammingGetMyWorkspaceQueryKey(version.spec.id, version.number), await call);

  const click = (rowId: string, shift: boolean, order: string[]) => {
    setSelected((current) => nextSelection(current, order, rowId, anchor, shift));
    setAnchor(rowId);
  };
  /** Right-clicking a row outside the selection selects just that row, for the menu to act on. */
  const rightClick = (rowId: string) => {
    if (selected.has(rowId)) return;
    setSelected(new Set([rowId]));
    setAnchor(rowId);
  };
  const toggleAll = (rowIds: string[]) =>
    setSelected((current) => {
      const next = new Set(current);
      const all = rowIds.every((id) => current.has(id));
      for (const id of rowIds) {
        if (all) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  const table = { columns: version.columns, markOf, selected, onToggleAll: toggleAll, onRowClick: click };

  return (
    <MarksMenu
      marks={[...selected].map(markOf)}
      groups={workspace.groups}
      disabled={version.rows.length === 0}
      onChange={(data: Omit<MarksUpdate, "rowIds">) =>
        save(updateMarks.mutateAsync({ ...where, data: { rowIds: [...selected], ...data } }))
      }
      onCreateGroup={(group) => save(createGroup.mutateAsync({ ...where, data: { ...group, rowIds: [...selected] } }))}
      onClearSelection={() => setSelected(new Set())}
    >
      <div className="grid gap-6">
        <TableSection title="All variables" rowCount={numbered.length}>
          <MarksTable
            {...table}
            caption={`${version.label}: ${version.rows.length} variables. Select rows, then right-click them to set their status, colour, note or group.`}
            rows={numbered}
            onRowContextMenu={rightClick}
            groupOf={(id) => groups.get(id)}
          />
        </TableSection>
        {workspace.groups.map((group) => {
          const rows = numbered.filter(({ row }) => markOf(row.id).groupId === group.id);
          return (
            <GroupSection
              key={group.id}
              group={group}
              rowCount={rows.length}
              status={shared(rows.map(({ row }) => markOf(row.id).status))}
              onStatus={(status) =>
                void save(
                  updateMarks.mutateAsync({ ...where, data: { rowIds: rows.map(({ row }) => row.id), status } }),
                ).catch((error: unknown) => toast.error(getApiErrorMessage(error)))
              }
              onEdit={(data) => save(updateGroup.mutateAsync({ ...where, groupId: group.id, data }))}
              onDelete={() =>
                save(deleteGroup.mutateAsync({ ...where, groupId: group.id })).catch((error: unknown) => {
                  toast.error(getApiErrorMessage(error));
                })
              }
            >
              <MarksTable
                {...table}
                caption={`Group ${group.name}: ${rows.length} variables.`}
                rows={rows}
                onRowContextMenu={rightClick}
              />
            </GroupSection>
          );
        })}
      </div>
    </MarksMenu>
  );
}
