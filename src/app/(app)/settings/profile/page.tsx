import type { Metadata } from "next";

import { SettingsPageView } from "@/features/settings/components/SettingsPageView";

export const metadata: Metadata = {
  title: "Profile · Settings",
};

export default function ProfileSettingsPage() {
  return <SettingsPageView page="profile" />;
}
