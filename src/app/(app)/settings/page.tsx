import { redirect } from "next/navigation";

import { settingsHref } from "@/components/app-shell/navigation";

/** /settings opens the first settings page. */
export default function SettingsPage() {
  redirect(settingsHref("profile"));
}
