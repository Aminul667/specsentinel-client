"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { getAuthMeQueryKey, useAuthVerifyEmail } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { DEFAULT_AFTER_AUTH_PATH, safeRedirectPath } from "@/lib/auth/redirect";
import { ResendVerificationForm } from "./ResendVerificationForm";


/**
 * Opened from the link in the verification email (/verify-email?token=...).
 * Sends the token once; the backend verifies the email and signs the user in.
 */
export function VerifyEmail() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  // Where the link leads after verifying, e.g. back to an invitation (checked)
  const next = safeRedirectPath(searchParams.get("next"));
  const returnTo = next === DEFAULT_AFTER_AUTH_PATH ? undefined : next;
  const queryClient = useQueryClient();
  const verify = useAuthVerifyEmail({
    mutation: {
      onSuccess: (user) => queryClient.setQueryData(getAuthMeQueryKey(), user),
    },
  });

  // A token works only once. React runs effects twice in development, so make
  // sure it's sent a single time (a second request would report "already used").
  const sent = useRef(false);
  const { mutate } = verify;
  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    mutate({ data: { token } });
  }, [token, mutate]);

  if (!token) {
    return (
      <Result
        icon={<CircleAlert className="size-6" aria-hidden />}
        tone="error"
        title="This link is incomplete"
        message="The verification link is missing its code. Open the link from the email again, or ask for a new one."
      >
        <ResendVerificationForm next={returnTo} />
      </Result>
    );
  }

  if (verify.isError) {
    return (
      <Result
        icon={<CircleAlert className="size-6" aria-hidden />}
        tone="error"
        title="We couldn't verify your email"
        message={`${getApiErrorMessage(verify.error)} Enter your email and we'll send you a new link.`}
      >
        <ResendVerificationForm next={returnTo} />
      </Result>
    );
  }

  if (verify.isSuccess) {
    return (
      <Result
        icon={<CircleCheck className="size-6" aria-hidden />}
        tone="success"
        title="Your email is verified"
        message={`Thanks, ${verify.data.name}. Your account is ready and you're signed in.`}
      >
        <Button asChild size="lg" className="w-full">
          <Link href={next}>{returnTo ? "Continue" : "Go to your dashboard"}</Link>
        </Button>
      </Result>
    );
  }

  return <VerifyEmailPending />;
}

/** Shown while the token is being checked (also the page's loading fallback). */
export function VerifyEmailPending() {
  return (
    <Result
      icon={<LoaderCircle className="size-6 animate-spin" aria-hidden />}
      tone="neutral"
      title="Verifying your email…"
      message="This only takes a moment."
    />
  );
}

const TONE_CLASSES = {
  success: "bg-success text-success-foreground",
  error: "bg-status-changes text-status-changes-foreground",
  neutral: "bg-accent text-accent-foreground",
} as const;

function Result({
  icon,
  tone,
  title,
  message,
  children,
}: {
  icon: React.ReactNode;
  tone: keyof typeof TONE_CLASSES;
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 text-center" aria-live="polite">
      <div className={`mx-auto flex size-12 items-center justify-center rounded-full ${TONE_CLASSES[tone]}`}>
        {icon}
      </div>
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      {children && <div className="text-left">{children}</div>}
    </div>
  );
}
