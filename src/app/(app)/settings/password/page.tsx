import type { Metadata } from "next";

import { SettingsPageView } from "@/features/settings/components/SettingsPageView";

export const metadata: Metadata = {
  title: "Password · Settings",
};

export default function PasswordSettingsPage() {
  return <SettingsPageView page="password" />;
}
