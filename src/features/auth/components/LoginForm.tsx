"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, MailWarning } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  getAuthMeQueryKey,
  useAuthLogin,
  useAuthResendVerification,
} from "@/api/generated/endpoints/auth/auth";
import { AuthLoginBody } from "@/api/generated/zod/auth/auth.zod";
import { AppForm, AppInputField, AppPasswordField, AppSubmitButton } from "@/components/app-form";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/fetcher";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { DEFAULT_AFTER_AUTH_PATH, safeRedirectPath } from "@/lib/auth/redirect";
import { GoogleButton } from "./GoogleButton";

/** Messages for `?error=` codes the API sends back after a failed Google sign-in. */
const GOOGLE_ERRORS: Record<string, string> = {
  google_failed: "Google sign-in didn't complete. Please try again.",
  account_blocked: "This account is blocked or no longer available. Please contact support.",
  google_account_conflict:
    "This email is already linked to a different Google account. Sign in with your password instead.",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const login = useAuthLogin();

  const next = safeRedirectPath(searchParams.get("next"));
  const googleError = GOOGLE_ERRORS[searchParams.get("error") ?? ""];
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function handleSubmit(values: { email: string; password: string }) {
    setUnverifiedEmail(null);
    try {
      const user = await login.mutateAsync({ data: values });
      queryClient.setQueryData(getAuthMeQueryKey(), user);
      toast.success(`Welcome back, ${user.name}`);
      router.push(next);
      router.refresh();
    } catch (error) {
      // Right password, but the email isn't verified: offer a new link instead of an error
      if (error instanceof ApiError && error.code === "email_not_verified") {
        setUnverifiedEmail(values.email);
        return;
      }
      throw error; // AppForm shows it (e.g. "Invalid email or password.")
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <h1 className="text-xl font-semibold">Sign in to SpecSentinel</h1>
        <p className="text-sm text-muted-foreground">Welcome back. Pick up where you left off.</p>
      </div>

      {googleError && (
        <p
          role="alert"
          className="flex gap-2 rounded-md bg-status-changes px-3 py-2 text-sm text-status-changes-foreground"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {googleError}
        </p>
      )}

      {unverifiedEmail && <UnverifiedNotice email={unverifiedEmail} />}

      <GoogleButton next={next} />

      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        or sign in with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <AppForm schema={AuthLoginBody} defaultValues={{ email: "", password: "" }} onSubmit={handleSubmit}>
        <AppInputField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="ann@company.com"
        />
        <div className="grid gap-1">
          <AppPasswordField name="password" label="Password" autoComplete="current-password" />
          <Link
            href="/forgot-password"
            className="justify-self-end text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <AppSubmitButton size="lg" className="w-full">
          Sign in
        </AppSubmitButton>
      </AppForm>

      <p className="text-center text-sm text-muted-foreground">
        New to SpecSentinel?{" "}
        <Link href={next === DEFAULT_AFTER_AUTH_PATH ? "/register" : `/register?${new URLSearchParams({ next })}`} className="font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

/** Shown when the password was right but the email still needs verifying. */
function UnverifiedNotice({ email }: { email: string }) {
  const resend = useAuthResendVerification({
    mutation: {
      onSuccess: () => toast.success("Verification email sent", { description: `Check ${email}.` }),
      onError: (error) =>
        toast.error("Couldn't send the email", { description: getApiErrorMessage(error) }),
    },
  });

  return (
    <div role="alert" className="grid gap-3 rounded-md bg-warning px-3 py-3 text-sm text-warning-foreground">
      <p className="flex gap-2">
        <MailWarning className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Please verify your email before signing in. We sent a link to <strong>{email}</strong>.
        </span>
      </p>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => resend.mutate({ data: { email } })}
        disabled={resend.isPending || resend.isSuccess}
      >
        {resend.isSuccess ? "Email sent" : resend.isPending ? "Sending…" : "Send a new link"}
      </Button>
    </div>
  );
}
