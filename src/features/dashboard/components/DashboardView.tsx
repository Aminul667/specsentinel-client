"use client";

import { MailWarning } from "lucide-react";
import { toast } from "sonner";

import { useAuthResendVerification } from "@/api/generated/endpoints/auth/auth";
import type { CurrentUser } from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks/useMe";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { firstNameOf } from "@/lib/format";
import { cn } from "@/lib/utils";
import { cardsFor, type DashboardCardDef } from "../cards";

const WIDTHS: Record<DashboardCardDef["width"], string> = {
  full: "lg:col-span-3",
  wide: "lg:col-span-2",
  narrow: "",
};

/**
 * /dashboard: one page for every account role, built from the cards each one's permissions
 * allow (`cardsFor`). Admins see the platform first, then their own work, which everyone sees.
 */
export function DashboardView() {
  const { data: user } = useMe();
  if (!user) return <DashboardSkeleton />;

  const { platform, work } = cardsFor(user.permissions);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      {/* The greeting is the top bar's title; the cards carry their own */}
      <AppBreadcrumbs
        items={[
          {
            lead: "Welcome back,",
            label: firstNameOf(user.name),
            className: "max-w-none text-lg font-semibold tracking-tight",
          },
        ]}
      />
      {!user.emailVerified && <VerifyEmailReminder user={user} />}
      {platform.length > 0 && <CardGrid label="Platform" cards={platform} />}
      <CardGrid label="Your work" cards={work} />
    </div>
  );
}

/** A section of cards (named for screen readers; the cards have visible titles). */
function CardGrid({ label, cards }: { label: string; cards: DashboardCardDef[] }) {
  return (
    <section aria-label={label}>
      <div className="grid gap-6 lg:grid-cols-3">
        {cards.map(({ id: cardId, width, Card }) => (
          // A card with nothing to show (e.g. no invitations) renders nothing: its cell goes too
          <div key={cardId} className={cn("min-w-0 empty:hidden", WIDTHS[width])}>
            <Card />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Same layout as the dashboard, shown while the signed-in user loads. */
function DashboardSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6" aria-busy="true" aria-label="Loading your dashboard">
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 w-full rounded-xl lg:col-span-2" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

function VerifyEmailReminder({ user }: { user: CurrentUser }) {
  const resend = useAuthResendVerification({
    mutation: {
      onSuccess: () => toast.success("Verification email sent", { description: `Check ${user.email}.` }),
      onError: (error) => toast.error("Couldn't send the email", { description: getApiErrorMessage(error) }),
    },
  });

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-lg bg-warning px-4 py-3 text-sm text-warning-foreground sm:flex-row sm:items-center"
    >
      <MailWarning className="size-5 shrink-0" aria-hidden />
      <p className="flex-1">
        Please verify your email address. We sent a link to <strong>{user.email}</strong>; you&apos;ll need a verified
        email to accept invitations.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => resend.mutate({ data: { email: user.email } })}
        disabled={resend.isPending || resend.isSuccess}
      >
        {resend.isSuccess ? "Email sent" : resend.isPending ? "Sending…" : "Send the link again"}
      </Button>
    </div>
  );
}
