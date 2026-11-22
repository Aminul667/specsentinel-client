"use client";

import { useState } from "react";

import { useAuthResendVerification } from "@/api/generated/endpoints/auth/auth";
import { AuthResendVerificationBody } from "@/api/generated/zod/auth/auth.zod";
import { AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";

/**
 * Ask for a new verification email (when a link has expired or is missing).
 * `next`: a page the new link leads back to after verifying (e.g. an invitation).
 */
export function ResendVerificationForm({ next }: { next?: string }) {
  const resend = useAuthResendVerification();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return (
      <p role="status" className="rounded-md bg-success px-3 py-2 text-sm text-success-foreground">
        If {sentTo} has an account that still needs verifying, a new link is on its way. Check
        your inbox.
      </p>
    );
  }

  return (
    <AppForm
      schema={AuthResendVerificationBody}
      defaultValues={{ email: "" }}
      onSubmit={async ({ email }) => {
        await resend.mutateAsync({ data: { email, next } });
        setSentTo(email);
      }}
    >
      <AppInputField name="email" label="Your email" type="email" autoComplete="email" />
      <AppSubmitButton className="w-full">Send a new link</AppSubmitButton>
    </AppForm>
  );
}
