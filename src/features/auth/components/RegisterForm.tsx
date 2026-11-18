"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { getAuthMeQueryKey, useAuthSignup } from "@/api/generated/endpoints/auth/auth";
import { AppForm, AppInputField, AppPasswordField, AppSubmitButton } from "@/components/app-form";
import { PASSWORD_MIN_LENGTH, type RegisterFormValues, registerFormSchema } from "../schema";
import { CheckEmail } from "./CheckEmail";
import { GoogleButton } from "./GoogleButton";

/** Where to go after signing up. TODO: the dashboard, once it exists. */
const AFTER_SIGNUP_PATH = "/";

export function RegisterForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signup = useAuthSignup();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  async function handleSubmit({ name, email, password }: RegisterFormValues) {
    // Throws ApiError on failure: AppForm shows it under the matching field
    const result = await signup.mutateAsync({ data: { name, email, password } });

    if (result.verificationRequired) {
      setPendingEmail(email);
      return;
    }

    // Verification is optional: the user is already signed in (cookies set)
    if (result.user) {
      queryClient.setQueryData(getAuthMeQueryKey(), result.user);
    }
    toast.success("Welcome to SpecSentinel", {
      description: "We've also emailed you a link to verify your address.",
    });
    router.push(AFTER_SIGNUP_PATH);
    router.refresh();
  }

  if (pendingEmail) {
    return <CheckEmail email={pendingEmail} onChangeEmail={() => setPendingEmail(null)} />;
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <h1 className="text-xl font-semibold">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Write and review NONMEM dataset specifications with your team.
        </p>
      </div>

      <GoogleButton next={AFTER_SIGNUP_PATH} />

      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        or sign up with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <AppForm
        schema={registerFormSchema}
        defaultValues={{ name: "", email: "", password: "", confirmPassword: "" }}
        onSubmit={handleSubmit}
      >
        <AppInputField name="name" label="Full name" autoComplete="name" placeholder="Ann Smith" />
        <AppInputField
          name="email"
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="ann@company.com"
        />
        <AppPasswordField
          name="password"
          label="Password"
          autoComplete="new-password"
          description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        />
        <AppPasswordField
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
        />
        <AppSubmitButton size="lg" className="w-full">
          Create account
        </AppSubmitButton>
      </AppForm>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
