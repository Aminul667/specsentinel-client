"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useAuthForgotPassword } from "@/api/generated/endpoints/auth/auth";
import { AuthForgotPasswordBody } from "@/api/generated/zod/auth/auth.zod";
import { AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";
import { Button } from "@/components/ui/button";

/** Ask for a password-reset link. The reply never reveals whether the email has an account. */
export function ForgotPasswordForm() {
  const forgot = useAuthForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return (
      <div className="grid gap-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <MailCheck className="size-6" aria-hidden />
        </div>
        <div className="grid gap-2">
          <h1 className="text-xl font-semibold">Check your email</h1>
          <p className="text-sm text-muted-foreground">
            If <span className="font-medium text-foreground">{sentTo}</span> has a SpecSentinel
            account, we&apos;ve sent it a link to reset your password. The link only works for a
            short time, so use it soon.
          </p>
        </div>
        <div className="grid gap-2">
          <Button asChild variant="outline">
            <Link href="/login">Back to sign in</Link>
          </Button>
          <Button variant="ghost" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Can&apos;t find it? Check your spam folder.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <h1 className="text-xl font-semibold">Forgot your password?</h1>
        <p className="text-sm text-muted-foreground">
          Enter the email you sign in with and we&apos;ll send you a link to choose a new password.
        </p>
      </div>

      <AppForm
        schema={AuthForgotPasswordBody}
        defaultValues={{ email: "" }}
        onSubmit={async ({ email }) => {
          await forgot.mutateAsync({ data: { email } });
          setSentTo(email);
        }}
      >
        <AppInputField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="ann@company.com"
        />
        <AppSubmitButton size="lg" className="w-full">
          Send reset link
        </AppSubmitButton>
      </AppForm>

      <p className="text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
