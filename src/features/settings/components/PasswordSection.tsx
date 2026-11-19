"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getAuthMeQueryKey,
  useAuthChangePassword,
  useAuthSetPassword,
} from "@/api/generated/endpoints/auth/auth";
import type { CurrentUser } from "@/api/generated/models";
import { AppForm, AppPasswordField, AppSubmitButton } from "@/components/app-form";
import {
  changePasswordFormSchema,
  NEW_PASSWORD_MIN_LENGTH,
  setPasswordFormSchema,
} from "../schema";
import { SettingsSection } from "./SettingsSection";

/** Change the password, or add one if the account only signs in with Google. */
export function PasswordSection({ user }: { user: CurrentUser }) {
  return user.hasPassword ? <ChangePassword /> : <SetPassword />;
}

const hint = `At least ${NEW_PASSWORD_MIN_LENGTH} characters.`;

function ChangePassword() {
  const queryClient = useQueryClient();
  const change = useAuthChangePassword();

  return (
    <SettingsSection
      title="Password"
      description="Changing your password signs you out on your other devices. This one stays signed in."
    >
      <AppForm
        schema={changePasswordFormSchema}
        defaultValues={{ currentPassword: "", newPassword: "", confirmPassword: "" }}
        onSubmit={async ({ currentPassword, newPassword }, form) => {
          const user = await change.mutateAsync({ data: { currentPassword, newPassword } });
          queryClient.setQueryData(getAuthMeQueryKey(), user);
          form.reset();
          toast.success("Password changed", { description: "Your other devices were signed out." });
        }}
      >
        <AppPasswordField name="currentPassword" label="Current password" autoComplete="current-password" />
        <AppPasswordField
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          description={hint}
        />
        <AppPasswordField name="confirmPassword" label="Confirm new password" autoComplete="new-password" />
        <AppSubmitButton className="justify-self-start">Change password</AppSubmitButton>
      </AppForm>
    </SettingsSection>
  );
}

function SetPassword() {
  const queryClient = useQueryClient();
  const setPassword = useAuthSetPassword();

  return (
    <SettingsSection
      title="Password"
      description="You sign in with Google. Add a password to also sign in with your email, or to unlink Google later."
    >
      <AppForm
        schema={setPasswordFormSchema}
        defaultValues={{ newPassword: "", confirmPassword: "" }}
        onSubmit={async ({ newPassword }) => {
          const user = await setPassword.mutateAsync({ data: { newPassword } });
          queryClient.setQueryData(getAuthMeQueryKey(), user);
          toast.success("Password added", { description: "You can now sign in with your email too." });
        }}
      >
        <AppPasswordField name="newPassword" label="Password" autoComplete="new-password" description={hint} />
        <AppPasswordField name="confirmPassword" label="Confirm password" autoComplete="new-password" />
        <AppSubmitButton className="justify-self-start">Add password</AppSubmitButton>
      </AppForm>
    </SettingsSection>
  );
}
