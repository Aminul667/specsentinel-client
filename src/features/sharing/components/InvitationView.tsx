"use client";

import { ArrowRight, CircleAlert, LoaderCircle, MailCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSharingAcceptInvitation, useSharingPreviewInvitation } from "@/api/generated/endpoints/sharing/sharing";
import type { InvitationPreview, ShareScope } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { useMe } from "@/features/auth/hooks/useMe";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { MEMBER_ROLE_DESCRIPTIONS, MEMBER_ROLES } from "@/features/specs/labels";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { formatDateTime } from "@/lib/format";

const PLACE_PATH: Record<ShareScope, string> = { project: "/projects", study: "/studies", spec: "/specs" };

/** Why an invitation can't be used any more, by its status. */
const CLOSED: Record<Exclude<InvitationPreview["status"], "pending">, (preview: InvitationPreview) => string> = {
  expired: (p) =>
    `This invitation expired on ${formatDateTime(p.expiresAt)}. Ask ${p.invitedBy ?? "the person who invited you"} for a new one.`,
  accepted: () => "This invitation has already been used.",
  revoked: () => "This invitation was cancelled.",
  unavailable: () => "What this invitation was for has been deleted.",
};

/**
 * /invitations/[token], opened from the invitation email: what it's for, and accepting it,
 * which needs signing in (or up) with the invited email address, verified.
 */
export function InvitationView() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const preview = useSharingPreviewInvitation(token);
  const me = useMe();
  const accept = useSharingAcceptInvitation();
  const refreshLists = useRefreshProjectData();
  const here = `/invitations/${token}`;
  const next = new URLSearchParams({ next: here }).toString();
  const logout = useLogout(`/login?${next}`);

  if (preview.isPending) {
    return (
      <Frame>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-40" />
      </Frame>
    );
  }
  if (preview.isError) {
    return (
      <Frame title="This invitation link doesn't work" icon={CircleAlert}>
        <p className="text-sm text-muted-foreground">{getApiErrorMessage(preview.error)}</p>
      </Frame>
    );
  }

  const invitation = preview.data;
  if (invitation.status !== "pending") {
    return (
      <Frame title="This invitation can't be used" icon={CircleAlert}>
        <p className="text-sm text-muted-foreground">{CLOSED[invitation.status](invitation)}</p>
        {me.data && (
          <Button variant="outline" asChild className="justify-self-start">
            <Link href="/dashboard">Go to your dashboard</Link>
          </Button>
        )}
      </Frame>
    );
  }

  const user = me.data;
  const sameEmail = user?.email.toLowerCase() === invitation.email;

  return (
    <Frame
      title={`${invitation.invitedBy ?? "Someone"} invited you to ${invitation.label}`}
      description={`As ${MEMBER_ROLES[invitation.role].toLowerCase()}: ${MEMBER_ROLE_DESCRIPTIONS[invitation.role].toLowerCase()}.`}
      icon={UserPlus}
    >
      <p className="text-sm text-muted-foreground">
        For <span className="font-medium text-foreground">{invitation.email}</span> only · expires{" "}
        {formatDateTime(invitation.expiresAt)}
      </p>

      {me.isPending ? (
        <Skeleton className="h-10 w-40" />
      ) : !user ? (
        <div className="grid gap-3">
          <p className="text-sm">Sign in, or create an account, with {invitation.email} to accept.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/login?${next}`}>Sign in to accept</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/register?${next}`}>Create an account</Link>
            </Button>
          </div>
        </div>
      ) : !sameEmail ? (
        <div className="grid gap-3">
          <Notice>
            You&apos;re signed in as <span className="font-medium">{user.email}</span>, but this invitation is for{" "}
            <span className="font-medium">{invitation.email}</span>.
          </Notice>
          <Button
            variant="outline"
            className="justify-self-start"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            Sign out and use {invitation.email}
          </Button>
        </div>
      ) : !user.emailVerified ? (
        <Notice icon={MailCheck}>
          Verify your email address first: open the link we emailed to {user.email}, then come back to this invitation.
        </Notice>
      ) : (
        <Button
          className="justify-self-start"
          disabled={accept.isPending}
          onClick={async () => {
            try {
              const accepted = await accept.mutateAsync({ token });
              await refreshLists();
              toast.success(`You now have access to ${accepted.label}`);
              // A review invitation goes straight to the version to review
              router.push(safeRedirectPath(accepted.path, `${PLACE_PATH[accepted.scope]}/${accepted.scopeId}`));
            } catch (error) {
              toast.error(getApiErrorMessage(error));
            }
          }}
        >
          {accept.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <ArrowRight aria-hidden />}
          Accept invitation
        </Button>
      )}
    </Frame>
  );
}

function Frame({
  title,
  description,
  icon: Icon,
  children,
}: {
  title?: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-start px-4 py-16">
      <Card className="w-full">
        {title && (
          <CardHeader className="gap-3">
            {Icon && (
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
            )}
            <CardTitle className="text-xl text-balance">
              {/* The page's main heading */}
              <h1>{title}</h1>
            </CardTitle>
            {description && <CardDescription className="text-pretty">{description}</CardDescription>}
          </CardHeader>
        )}
        <CardContent className="grid gap-4">{children}</CardContent>
      </Card>
    </main>
  );
}

function Notice({
  icon: Icon = CircleAlert,
  children,
}: {
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
