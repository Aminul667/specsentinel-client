import type { Metadata } from "next";

import { SettingsView } from "@/features/settings/components/SettingsView";

export const metadata: Metadata = {
  title: "Account settings",
};

export default function SettingsPage() {
  return <SettingsView />;
}
