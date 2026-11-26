"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { GreetingClock } from "./GreetingClock";
import { findNavItem } from "./navigation";
import { TopbarBreadcrumbs, useCrumbs } from "./TopbarBreadcrumbs";

const DEFAULT_TITLE = "SpecSentinel";

/** Top bar of the signed-in area: sidebar toggle, where you are, greeting and clock, notifications, light/dark switch. */
export function AppTopbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-5" />
      {/* The page's breadcrumbs, or the section's name for pages without them (Dashboard,
          Settings). The name depends on the URL, unknown while prerendering dynamic routes */}
      <div className="min-w-0 flex-1">
        <Suspense fallback={<SectionTitle title={DEFAULT_TITLE} />}>
          <CurrentPlace />
        </Suspense>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <GreetingClock />
        <Separator orientation="vertical" className="mx-2 hidden data-[orientation=vertical]:h-8 md:block" />
        <NotificationBell />
        <ThemeToggle />
      </div>
    </header>
  );
}

function CurrentPlace() {
  const pathname = usePathname();
  const crumbs = useCrumbs();
  if (crumbs?.length) return <TopbarBreadcrumbs crumbs={crumbs} />;
  return <SectionTitle title={findNavItem(pathname)?.label ?? DEFAULT_TITLE} />;
}

function SectionTitle({ title }: { title: string }) {
  return <h1 className="text-sm font-medium">{title}</h1>;
}
