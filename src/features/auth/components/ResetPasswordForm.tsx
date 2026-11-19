"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { getAuthMeQueryKey, useAuthResetPassword } from "@/api/generated/endpoints/auth/auth";
import { AppForm, AppPasswordField, AppSubmitButton } from "@/components/app-form";
import { Button } from "@/components/ui/button";
import { PASSWORD_MIN_LENGTH, type ResetPasswordFormValues, resetPasswordFormSchema } from "../schema";

/** Opened from the link in the reset email (/reset-password?token=...). */
export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const queryClient = useQueryClient();
  const reset = useAuthResetPassword();
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <Notice
        tone="error"
        title="This link is incomplete"
        message="The reset link is missing its code. Open the link from the email again, or ask for a new one."
      >
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Get a new link</Link>
        </Button>
      </Notice>
    );
  }

  if (done) {
    return (
      <Notice
        tone="success"
        title="Your password is updated"
        message="For your security, you've been signed out on all devices. Sign in with your new password."
      >
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </Notice>
    );
  }

  async function handleSubmit({ newPassword }: ResetPasswordFormValues) {
    // Throws ApiError on failure (e.g. "This link is invalid or has expired."): AppForm shows it
    await reset.mutateAsync({ data: { token: token ?? "", newPassword } });
    // Every session was revoked on the server
    queryClient.setQueryData(getAuthMeQueryKey(), null);
    setDone(true);
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <h1 className="text-xl font-semibold">Choose a new password</h1>
        <p className="text-sm text-muted-foreground">
          After you change it, you&apos;ll be signed out on all devices.
        </p>
      </div>

      <AppForm
        schema={resetPasswordFormSchema}
        defaultValues={{ newPassword: "", confirmPassword: "" }}
        onSubmit={handleSubmit}
      >
        <AppPasswordField
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        />
        <AppPasswordField name="confirmPassword" label="Confirm new password" autoComplete="new-password" />
        <AppSubmitButton size="lg" className="w-full">
          Update password
        </AppSubmitButton>
      </AppForm>

      <p className="text-center text-sm text-muted-foreground">
        Link expired?{" "}
        <Link
          href="/forgot-password"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Get a new one
        </Link>
      </p>
    </div>
  );
}

const TONES = {
  success: { classes: "bg-success text-success-foreground", Icon: CircleCheck },
  error: { classes: "bg-status-changes text-status-changes-foreground", Icon: CircleAlert },
} as const;

function Notice({
  tone,
  title,
  message,
  children,
}: {
  tone: keyof typeof TONES;
  title: string;
  message: string;
  children: React.ReactNode;
}) {
  const { classes, Icon } = TONES[tone];
  return (
    <div className="grid gap-6 text-center" aria-live="polite">
      <div className={`mx-auto flex size-12 items-center justify-center rounded-full ${classes}`}>
        <Icon className="size-6" aria-hidden />
      </div>
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      {children}
    </div>
  );
}
