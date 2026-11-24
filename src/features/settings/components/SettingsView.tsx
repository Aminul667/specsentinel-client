"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks/useMe";
import { NotificationsSection } from "./NotificationsSection";
import { PasswordSection } from "./PasswordSection";
import { ProfileSection } from "./ProfileSection";
import { SignInMethodsSection } from "./SignInMethodsSection";

export function SettingsView() {
  const { data: user } = useMe();

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <div className="grid gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">Account settings</h2>
        <p className="text-muted-foreground">
          Your profile, password, the ways you sign in, and your email notifications.
        </p>
      </div>

      {user ? (
        <>
          {/* key: reset the forms if the signed-in user changes */}
          <ProfileSection key={`profile-${user.id}`} user={user} />
          <PasswordSection key={`password-${user.id}-${user.hasPassword}`} user={user} />
          <SignInMethodsSection user={user} />
          <NotificationsSection key={`notifications-${user.id}`} />
        </>
      ) : (
        <div className="grid gap-6" aria-busy="true" aria-label="Loading your settings">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      )}
    </div>
  );
}
