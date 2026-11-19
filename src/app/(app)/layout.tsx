import { AppShell } from "@/components/app-shell/AppShell";

/**
 * The signed-in area (dashboard, specs, settings, admin): sidebar + top bar.
 * Signed-out visitors are sent to /login?next=… by src/proxy.ts on the server and
 * RequireSignedIn in the browser.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
