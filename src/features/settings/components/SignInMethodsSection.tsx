"use client";

import { useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { getAuthMeQueryKey, useAuthUnlinkGoogle } from "@/api/generated/endpoints/auth/auth";
import type { CurrentUser } from "@/api/generated/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GoogleButton } from "@/features/auth/components/GoogleButton";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { SettingsSection } from "./SettingsSection";

export function SignInMethodsSection({ user }: { user: CurrentUser }) {
  const googleLinked = user.linkedProviders.includes("google");

  return (
    <SettingsSection title="Sign-in methods" description="The ways you can sign in to SpecSentinel.">
      <ul className="grid divide-y rounded-lg border">
        <li className="flex flex-wrap items-center gap-3 p-4">
          <MethodIcon>
            <KeyRound className="size-4" aria-hidden />
          </MethodIcon>
          <div className="grid min-w-0 flex-1">
            <span className="text-sm font-medium">Email and password</span>
            <span className="truncate text-sm text-muted-foreground">{user.email}</span>
          </div>
          <Badge variant={user.hasPassword ? "secondary" : "outline"}>
            {user.hasPassword ? "Set up" : "No password"}
          </Badge>
        </li>
        <li className="grid gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <MethodIcon>
              <span className="text-sm font-semibold" aria-hidden>
                G
              </span>
            </MethodIcon>
            <div className="grid min-w-0 flex-1">
              <span className="text-sm font-medium">Google</span>
              <span className="text-sm text-muted-foreground">
                {googleLinked ? "Linked to your account" : "Not linked"}
              </span>
            </div>
            <Badge variant={googleLinked ? "secondary" : "outline"}>{googleLinked ? "Linked" : "Not linked"}</Badge>
          </div>
          {googleLinked ? <UnlinkGoogle canUnlink={user.hasPassword} /> : <LinkGoogle email={user.email} />}
        </li>
      </ul>
    </SettingsSection>
  );
}

function MethodIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
      {children}
    </div>
  );
}

function LinkGoogle({ email }: { email: string }) {
  return (
    <div className="grid gap-2 sm:max-w-sm">
      <p className="text-sm text-muted-foreground">
        Sign in with the Google account for <span className="font-medium text-foreground">{email}</span> to link it.
      </p>
      <GoogleButton next="/settings" label="Link Google account" />
    </div>
  );
}

/** Two-step unlink: the button asks for confirmation inline (no modal). */
function UnlinkGoogle({ canUnlink }: { canUnlink: boolean }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const unlink = useAuthUnlinkGoogle({
    mutation: {
      onSuccess: (user) => {
        queryClient.setQueryData(getAuthMeQueryKey(), user);
        setConfirming(false);
        toast.success("Google unlinked", { description: "Sign in with your email and password from now on." });
      },
      onError: (error) => toast.error("Couldn't unlink Google", { description: getApiErrorMessage(error) }),
    },
  });

  if (!canUnlink) {
    return (
      <p className="text-sm text-muted-foreground">
        To unlink Google, add a password first, so you can still sign in.
      </p>
    );
  }

  if (!confirming) {
    return (
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setConfirming(true)}>
        Unlink Google
      </Button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-label="Confirm unlinking Google"
      className="grid gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"
    >
      <p>Unlink Google? You&apos;ll sign in with your email and password only.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" size="sm" onClick={() => unlink.mutate()} disabled={unlink.isPending}>
          {unlink.isPending ? "Unlinking…" : "Unlink Google"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={unlink.isPending}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
