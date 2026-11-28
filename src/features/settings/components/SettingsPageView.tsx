"use client";

import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { SETTINGS_PAGES, type SettingsPage, settingsHref } from "@/components/app-shell/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks/useMe";
import { NotificationsSection } from "./NotificationsSection";
import { PasswordSection } from "./PasswordSection";
import { ProfileSection } from "./ProfileSection";
import { SignInMethodsSection } from "./SignInMethodsSection";

/** One settings page (each is its own route, listed under Settings in the sidebar). */
export function SettingsPageView({ page }: { page: SettingsPage }) {
  const { data: user } = useMe();
  const label = SETTINGS_PAGES.find((item) => item.slug === page)?.label ?? "Settings";

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <AppBreadcrumbs items={[{ label: "Settings", href: settingsHref("profile") }, { label }]} />
      {user ? (
        // key: reset the forms if the signed-in user changes
        <>
          {page === "profile" && <ProfileSection key={`profile-${user.id}`} user={user} />}
          {page === "password" && <PasswordSection key={`password-${user.id}-${user.hasPassword}`} user={user} />}
          {page === "sign-in" && <SignInMethodsSection user={user} />}
          {page === "mention-emails" && <NotificationsSection key={`notifications-${user.id}`} />}
        </>
      ) : (
        <Skeleton className="h-72 w-full rounded-xl" aria-busy="true" aria-label={`Loading ${label}`} />
      )}
    </div>
  );
}
