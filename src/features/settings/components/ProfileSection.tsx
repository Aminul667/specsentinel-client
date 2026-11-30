"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MailWarning } from "lucide-react";
import { toast } from "sonner";

import { getAuthMeQueryKey, useAuthResendVerification } from "@/api/generated/endpoints/auth/auth";
import { useUsersUpdateMe } from "@/api/generated/endpoints/users/users";
import type { CurrentUser } from "@/api/generated/models";
import { AppForm, AppInputField, AppSubmitButton } from "@/components/app-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { profileFormSchema } from "../schema";
import { ProfilePhoto } from "./ProfilePhoto";
import { SettingsSection } from "./SettingsSection";

export function ProfileSection({ user }: { user: CurrentUser }) {
  const queryClient = useQueryClient();
  const updateMe = useUsersUpdateMe();

  return (
    <SettingsSection title="Profile" description="How you appear to people you share specifications with.">
      <div className="grid gap-6">
        <ProfilePhoto user={user} />
        <AppForm
          schema={profileFormSchema}
          defaultValues={{ name: user.name, phone: user.phone ?? "" }}
          onSubmit={async ({ name, phone }, form) => {
            const updated = await updateMe.mutateAsync({ data: { name, phone: phone || null } });
            queryClient.setQueryData(getAuthMeQueryKey(), updated);
            form.reset({ name: updated.name, phone: updated.phone ?? "" });
            toast.success("Profile saved");
          }}
        >
          <AppInputField name="name" label="Full name" autoComplete="name" />
          <AppInputField
            name="phone"
            label="Phone number (optional)"
            type="tel"
            autoComplete="tel"
            placeholder="+880 1712 345678"
            description="With your country code. Only you can see it."
          />
          <AppSubmitButton className="justify-self-start">Save profile</AppSubmitButton>
        </AppForm>

        <div className="grid gap-2 border-t pt-6">
          <Label htmlFor="settings-email">Email</Label>
          <div className="flex flex-wrap items-center gap-2">
            <span id="settings-email" className="text-sm">
              {user.email}
            </span>
            {user.emailVerified ? (
              <Badge className="bg-success text-success-foreground">
                <BadgeCheck aria-hidden />
                Verified
              </Badge>
            ) : (
              <Badge className="bg-warning text-warning-foreground">
                <MailWarning aria-hidden />
                Not verified
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">Your email can&apos;t be changed yet.</p>
          {!user.emailVerified && <ResendVerification email={user.email} />}
        </div>
      </div>
    </SettingsSection>
  );
}

function ResendVerification({ email }: { email: string }) {
  const resend = useAuthResendVerification({
    mutation: {
      onSuccess: () => toast.success("Verification email sent", { description: `Check ${email}.` }),
      onError: (error) => toast.error("Couldn't send the email", { description: getApiErrorMessage(error) }),
    },
  });
  return (
    <Button
      variant="outline"
      size="sm"
      className="justify-self-start"
      onClick={() => resend.mutate({ data: { email } })}
      disabled={resend.isPending || resend.isSuccess}
    >
      {resend.isSuccess ? "Email sent" : resend.isPending ? "Sending…" : "Send verification email"}
    </Button>
  );
}
