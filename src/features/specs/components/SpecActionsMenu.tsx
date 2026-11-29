"use client";

import { ChevronDown, FileStack, Pencil, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useSpecsDeleteSpec, useSpecsGetSpec } from "@/api/generated/endpoints/specs/specs";
import type { SpecSummary } from "@/api/generated/models";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { ACTION_TINTS } from "@/components/shared/actionTints";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { ShareDialog } from "@/features/sharing/components/ShareDialog";
import { newVersionBlockedReason, versionPath } from "../versionLinks";
import { NewVersionDialog } from "./NewVersionDialog";
import { RenameSpecDialog } from "./SpecFormDialog";

type Open = "new-version" | "rename" | "share" | "delete" | null;

/** The version page's "Actions" button, for the whole specification: new version, rename, share, delete. */
export function SpecActionsMenu({ spec }: { spec: SpecSummary }) {
  const router = useRouter();
  const refresh = useRefreshProjectData();
  const remove = useSpecsDeleteSpec();
  // With its versions, to know whether a new version can start
  const full = useSpecsGetSpec(spec.id);
  const [open, setOpen] = useState<Open>(null);
  const close = (next: boolean) => !next && setOpen(null);
  const can = (permission: string) => spec.permissions.includes(permission);
  const blocked = full.data ? newVersionBlockedReason(full.data) : "Loading…";

  if (!can("view")) return null;
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={ACTION_TINTS.menu}>
            Actions
            <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {can("edit") && (
            <>
              <DropdownMenuItem
                disabled={blocked !== null}
                title={blocked ?? undefined}
                onSelect={() => setOpen("new-version")}
              >
                <FileStack aria-hidden />
                New version
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setOpen("rename")}>
                <Pencil aria-hidden />
                Rename specification
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={() => setOpen("share")}>
            <Users aria-hidden />
            {can("share") ? "Share specification" : "People with access"}
          </DropdownMenuItem>
          {can("delete") && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setOpen("delete")}>
                <Trash2 aria-hidden />
                Delete specification
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {full.data && (
        <NewVersionDialog
          specs={[full.data]}
          open={open === "new-version"}
          onOpenChange={close}
          onCreated={(version) => router.push(versionPath(spec.id, version.number))}
        />
      )}
      <RenameSpecDialog spec={spec} open={open === "rename"} onOpenChange={close} />
      <ShareDialog
        place="specs"
        placeId={spec.id}
        placeLabel={spec.identifier}
        inheritedNote={`People with access to project ${spec.project.code} or study ${spec.study.number} also have access to this specification.`}
        afterLeaveHref={`/studies/${spec.study.id}`}
        canShare={can("share")}
        open={open === "share"}
        onOpenChange={close}
      />
      <ConfirmDeleteDialog
        thing={spec.identifier}
        consequence="All its versions are deleted too. This can't be undone from the app."
        open={open === "delete"}
        onOpenChange={close}
        onConfirm={async () => {
          await remove.mutateAsync({ specId: spec.id });
          toast.success(`${spec.identifier} deleted`);
          router.push(`/studies/${spec.study.id}`);
          await refresh();
        }}
      />
    </>
  );
}
