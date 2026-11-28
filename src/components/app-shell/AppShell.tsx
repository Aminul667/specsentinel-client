"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { RequireSignedIn } from "@/features/auth/components/RequireSignedIn";
import { useMe } from "@/features/auth/hooks/useMe";
import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";
import { BreadcrumbsProvider } from "./TopbarBreadcrumbs";

/**
 * Frame of every signed-in page: sidebar, top bar and the page content.
 *
 * The frame and {children} always render (never gated on the user), so the whole
 * route prerenders into the static shell and navigations are instant. Parts that
 * need the user (sidebar footer, admin links, page data) show placeholders until
 * it loads.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: user } = useMe();

  return (
    <RequireSignedIn>
      <SidebarProvider>
        <AppSidebar user={user ?? undefined} />
        <SidebarInset>
          {/* Pages hand their breadcrumbs to the top bar (AppBreadcrumbs) */}
          <BreadcrumbsProvider>
            <AppTopbar />
            <main className="flex-1 p-3 md:p-4">{children}</main>
          </BreadcrumbsProvider>
        </SidebarInset>
      </SidebarProvider>
    </RequireSignedIn>
  );
}
