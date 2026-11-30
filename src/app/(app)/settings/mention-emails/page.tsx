import type { Metadata } from "next";

import { SettingsPageView } from "@/features/settings/components/SettingsPageView";

export const metadata: Metadata = {
  title: "Mention emails · Settings",
};

export default function MentionEmailsSettingsPage() {
  return <SettingsPageView page="mention-emails" />;
}
