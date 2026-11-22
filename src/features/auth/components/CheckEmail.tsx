"use client";

import { MailCheck } from "lucide-react";
import { toast } from "sonner";

import { useAuthResendVerification } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

type CheckEmailProps = {
  email: string;
  /** Go back to the form, e.g. to fix a mistyped address. */
  onChangeEmail: () => void;
  /** A page the verification link leads back to (e.g. an invitation). */
  next?: string;
};

/** Shown after sign-up when the email must be verified before signing in. */
export function CheckEmail({ email, onChangeEmail, next }: CheckEmailProps) {
  const resend = useAuthResendVerification({
    mutation: {
      onSuccess: () => toast.success("Email sent again", { description: `Check ${email}.` }),
      onError: (error) => toast.error("Couldn't send the email", { description: getApiErrorMessage(error) }),
    },
  });

  return (
    <div className="grid gap-6 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <MailCheck className="size-6" aria-hidden />
      </div>
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We sent a verification link to <span className="font-medium text-foreground">{email}</span>.
          Open it to finish creating your account. The link expires in 24 hours.
        </p>
      </div>
      <div className="grid gap-2">
        <Button
          variant="outline"
          onClick={() => resend.mutate({ data: { email, next } })}
          disabled={resend.isPending}
        >
          {resend.isPending ? "Sending…" : "Send the email again"}
        </Button>
        <Button variant="ghost" onClick={onChangeEmail}>
          Use a different email
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Can&apos;t find it? Check your spam folder.</p>
    </div>
  );
}
