"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MailOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  getSharingListMyInvitationsQueryKey,
  useSharingAcceptMyInvitation,
  useSharingListMyInvitations,
} from "@/api/generated/endpoints/sharing/sharing";
import type { MyInvitation } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRefreshNotifications } from "@/features/notifications/hooks/useRefreshNotifications";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { acceptedPath } from "@/features/sharing/paths";
import { MEMBER_ROLES } from "@/features/specs/labels";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDateTime } from "@/lib/format";

/**
 * Open invitations to your email address, to accept here without the email's link.
 * Shown only when there are any; invitation notifications open it (#invitations).
 */
export function InvitationsCard() {
  const invitations = useSharingListMyInvitations();
  if (!invitations.data?.length) return null;

  return (
    <Card id="invitations" className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailOpen className="size-5 text-muted-foreground" aria-hidden />
          Invitations for you
        </CardTitle>
        <CardDescription>Accept to get access. They&apos;re also in your email.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid divide-y rounded-lg border">
          {invitations.data.map((invitation) => (
            <li key={invitation.id}>
              <InvitationRow invitation={invitation} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function InvitationRow({ invitation }: { invitation: MyInvitation }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accept = useSharingAcceptMyInvitation();
  const refreshProjects = useRefreshProjectData();
  const refreshNotifications = useRefreshNotifications();

  return (
    <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="text-sm">
          <span className="font-medium">{invitation.label}</span> as {MEMBER_ROLES[invitation.role]}
        </p>
        <p className="text-sm text-muted-foreground">
          {invitation.invitedBy ? `From ${invitation.invitedBy} · ` : ""}
          <span className="tabular-nums">expires {formatDateTime(invitation.expiresAt)}</span>
        </p>
      </div>
      <Button
        size="sm"
        className="shrink-0"
        disabled={accept.isPending}
        onClick={async () => {
          try {
            const accepted = await accept.mutateAsync({ invitationId: invitation.id });
            await Promise.all([
              refreshProjects(),
              refreshNotifications(),
              queryClient.invalidateQueries({ queryKey: getSharingListMyInvitationsQueryKey() }),
            ]);
            toast.success(`You now have access to ${accepted.label}`);
            router.push(acceptedPath(accepted));
          } catch (error) {
            toast.error(getApiErrorMessage(error));
          }
        }}
      >
        Accept
      </Button>
    </div>
  );
}
