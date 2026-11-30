import type { Metadata } from "next";

import { SettingsPageView } from "@/features/settings/components/SettingsPageView";

export const metadata: Metadata = {
  title: "Sign-in methods · Settings",
};

export default function SignInSettingsPage() {
  return <SettingsPageView page="sign-in" />;
}
