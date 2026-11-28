"use client";

import { Check, ChevronDown, LogOut, RotateCw, Send, UserPlus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  useSharingChangeRole,
  useSharingInvite,
  useSharingListMembers,
  useSharingRemoveMember,
  useSharingRevokeInvitation,
} from "@/api/generated/endpoints/sharing/sharing";
import type { InvitationRead, MemberRead, MemberRole, SharePath } from "@/api/generated/models";
import { SharingInviteBody } from "@/api/generated/zod/sharing/sharing.zod";
import { AppForm, AppInputField, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { FormDialog } from "@/components/shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useMe } from "@/features/auth/hooks/useMe";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { MEMBER_ROLE_DESCRIPTIONS, MEMBER_ROLES } from "@/features/specs/labels";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDateTime } from "@/lib/format";

const ROLE_ORDER: MemberRole[] = ["viewer", "reviewer", "editor", "owner"];
const INVITE_ROLE_OPTIONS = ROLE_ORDER.map((role) => ({
  value: role,
  label: MEMBER_ROLES[role],
  description: MEMBER_ROLE_DESCRIPTIONS[role],
}));

type ShareDialogProps = {
  place: SharePath;
  placeId: string;
  /** e.g. "project BX-100", "SPEC-1001-PPK". */
  placeLabel: string;
  /** What else gives access, e.g. "People with access to the project also see this study." */
  inheritedNote?: string;
  /** Where to go after leaving it yourself. */
  afterLeaveHref: string;
  /** Owners share; other members only see who has access (and can leave). */
  canShare: boolean;
  /** The button that opens it; leave out when `open` is controlled elsewhere (e.g. a menu). */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Who has access to a project, study or specification: owners invite people by email
 * with a role, change roles, remove people and manage open invitations; anyone can leave.
 */
export function ShareDialog({
  place,
  placeId,
  placeLabel,
  inheritedNote,
  afterLeaveHref,
  canShare,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: ShareDialogProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  return (
    <FormDialog
      title={canShare ? `Share ${placeLabel}` : `People with access to ${placeLabel}`}
      description={
        canShare
          ? "People you invite get access to it and everything inside it, with the role you choose."
          : "Who has been added here, and their role. Only owners can invite people or change roles."
      }
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      {open && (
        <ShareContent
          place={place}
          placeId={placeId}
          placeLabel={placeLabel}
          inheritedNote={inheritedNote}
          afterLeaveHref={afterLeaveHref}
          onLeft={() => setOpen(false)}
        />
      )}
    </FormDialog>
  );
}

function ShareContent({
  place,
  placeId,
  placeLabel,
  inheritedNote,
  afterLeaveHref,
  onLeft,
}: Omit<ShareDialogProps, "trigger" | "canShare"> & { onLeft: () => void }) {
  const router = useRouter();
  const me = useMe().data;
  const info = useSharingListMembers(place, placeId);
  const invite = useSharingInvite();
  const changeRole = useSharingChangeRole();
  const remove = useSharingRemoveMember();
  const revoke = useSharingRevokeInvitation();
  const refreshLists = useRefreshProjectData();
  const [removing, setRemoving] = useState<MemberRead | null>(null);

  const reload = () => void info.refetch();
  const sendInvitation = async (email: string, role: MemberRole) => {
    await invite.mutateAsync({ place, placeId, data: { email, role } });
    reload();
  };

  if (info.isPending) {
    return (
      <div className="grid gap-3" aria-busy="true" aria-label="Loading who has access">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (info.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {getApiErrorMessage(info.error)}
      </p>
    );
  }

  const { members, invitations, canShare } = info.data;

  return (
    <div className="grid gap-6">
      {canShare && (
        <section aria-label="Invite someone" className="grid gap-3">
          <AppForm
            schema={SharingInviteBody}
            defaultValues={{ email: "", role: "reviewer" }}
            onSubmit={async (values, form) => {
              await sendInvitation(values.email, values.role);
              toast.success(`Invitation sent to ${values.email}`);
              form.reset({ email: "", role: values.role });
            }}
          >
            <AppInputField
              name="email"
              label="Email address"
              type="email"
              autoComplete="off"
              placeholder="ben@company.com"
            />
            <AppRadioCardsField name="role" label="Role" options={INVITE_ROLE_OPTIONS} />
            <AppSubmitButton className="justify-self-start">
              <Send aria-hidden />
              Send invitation
            </AppSubmitButton>
          </AppForm>
        </section>
      )}

      <section aria-labelledby="share-members" className="grid gap-2">
        <h3 id="share-members" className="text-sm font-semibold">
          People with access
        </h3>
        <ul className="grid divide-y rounded-lg border">
          {members.map((member) => {
            const isMe = member.userId === me?.id;
            return (
              <li key={member.userId} className="flex items-center gap-3 px-3 py-2.5">
                <UserAvatar user={member} />
                <div className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-medium">
                    {member.name}
                    {isMe && <span className="font-normal text-muted-foreground"> (you)</span>}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{member.email}</span>
                </div>
                {canShare ? (
                  <RolePicker
                    role={member.role}
                    label={`Role of ${member.name}`}
                    onChange={async (role) => {
                      try {
                        await changeRole.mutateAsync({ place, placeId, memberId: member.userId, data: { role } });
                        toast.success(`${member.name} is now ${MEMBER_ROLES[role].toLowerCase()}`);
                        reload();
                        void refreshLists();
                      } catch (error) {
                        toast.error(getApiErrorMessage(error));
                      }
                    }}
                  />
                ) : (
                  <Badge variant="outline">{MEMBER_ROLES[member.role]}</Badge>
                )}
                {(canShare || isMe) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setRemoving(member)}
                    aria-label={isMe ? "Leave" : `Remove ${member.name}`}
                    title={isMe ? "Leave" : "Remove access"}
                  >
                    {isMe ? <LogOut aria-hidden /> : <X aria-hidden />}
                  </Button>
                )}
              </li>
            );
          })}
          {members.length === 0 && (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">Nobody has been added here directly.</li>
          )}
        </ul>
        {inheritedNote && <p className="text-xs text-muted-foreground">{inheritedNote}</p>}
      </section>

      {canShare && invitations.length > 0 && (
        <section aria-labelledby="share-invitations" className="grid gap-2">
          <h3 id="share-invitations" className="text-sm font-semibold">
            Invitations sent
          </h3>
          <ul className="grid divide-y rounded-lg border">
            {invitations.map((invitation) => (
              <InvitationRow
                key={invitation.id}
                invitation={invitation}
                onResend={async () => {
                  try {
                    await sendInvitation(invitation.email, invitation.role);
                    toast.success(`New invitation sent to ${invitation.email}`);
                  } catch (error) {
                    toast.error(getApiErrorMessage(error));
                  }
                }}
                onCancel={async () => {
                  try {
                    await revoke.mutateAsync({ invitationId: invitation.id });
                    toast.success(`Invitation to ${invitation.email} cancelled`);
                    reload();
                  } catch (error) {
                    toast.error(getApiErrorMessage(error));
                  }
                }}
              />
            ))}
          </ul>
        </section>
      )}

      {removing && (
        <ConfirmDeleteDialog
          thing={removing.userId === me?.id ? `your access to ${placeLabel}` : `${removing.name}'s access`}
          consequence={
            removing.userId === me?.id
              ? "You won't see it any more unless someone invites you again."
              : `They won't see ${placeLabel} any more, unless they have access through something above it.`
          }
          open
          onOpenChange={(next) => !next && setRemoving(null)}
          onConfirm={async () => {
            try {
              await remove.mutateAsync({ place, placeId, memberId: removing.userId });
            } catch (error) {
              toast.error(getApiErrorMessage(error));
              return;
            }
            void refreshLists();
            if (removing.userId === me?.id) {
              toast.success(`You left ${placeLabel}`);
              onLeft();
              router.push(afterLeaveHref);
            } else {
              toast.success(`${removing.name} no longer has access`);
              reload();
            }
          }}
        />
      )}
    </div>
  );
}

/** A role, changeable from a small menu (with what each role can do). */
function RolePicker({
  role,
  label,
  onChange,
}: {
  role: MemberRole;
  label: string;
  onChange: (role: MemberRole) => void;
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`${label}: ${MEMBER_ROLES[role]}`}>
          {MEMBER_ROLES[role]}
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {ROLE_ORDER.map((option) => (
          <DropdownMenuItem
            key={option}
            className="items-start py-2"
            onSelect={() => option !== role && onChange(option)}
          >
            <span className="grid flex-1 gap-0.5">
              <span className="font-medium">{MEMBER_ROLES[option]}</span>
              <span className="text-xs text-muted-foreground">{MEMBER_ROLE_DESCRIPTIONS[option]}</span>
            </span>
            {option === role && <Check className="mt-0.5 size-4 text-primary" aria-label="Current role" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function InvitationRow({
  invitation,
  onResend,
  onCancel,
}: {
  invitation: InvitationRead;
  onResend: () => void;
  onCancel: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <UserPlus className="size-4" aria-hidden />
      </span>
      <div className="grid min-w-0 flex-1">
        <span className="truncate text-sm font-medium">{invitation.email}</span>
        <span className="text-xs text-muted-foreground">
          {MEMBER_ROLES[invitation.role]} ·{" "}
          {invitation.expired ? (
            <span className="text-destructive">Expired</span>
          ) : (
            `Expires ${formatDateTime(invitation.expiresAt)}`
          )}
        </span>
      </div>
      <Button variant="ghost" size="sm" onClick={onResend} title="Send a new link (valid for another 72 hours)">
        <RotateCw aria-hidden />
        Resend
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-destructive"
        onClick={onCancel}
        title="Cancel the invitation (its link stops working)"
      >
        Cancel
      </Button>
    </li>
  );
}

/**
 * The sharing button of a project, study or specification page, from the user's `permissions`
 * there: "Share" for owners, "People" (who has access) for other members, nothing for someone
 * who sees it only through something inside it.
 */
export function ShareButton({
  permissions,
  ...props
}: Omit<ShareDialogProps, "trigger" | "canShare" | "open" | "onOpenChange"> & { permissions: string[] }) {
  if (!permissions.includes("view")) return null;
  const canShare = permissions.includes("share");
  return (
    <ShareDialog
      {...props}
      canShare={canShare}
      trigger={
        <Button variant="outline">
          <Users aria-hidden />
          {canShare ? "Share" : "People"}
        </Button>
      }
    />
  );
}
