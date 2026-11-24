"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { findNavItem } from "./navigation";

const DEFAULT_TITLE = "SpecSentinel";

/** Top bar of the signed-in area: sidebar toggle, section title, notifications, light/dark switch. */
export function AppTopbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-5" />
      {/* The title depends on the URL, unknown while prerendering dynamic routes */}
      <Suspense fallback={<SectionTitle title={DEFAULT_TITLE} />}>
        <CurrentSectionTitle />
      </Suspense>
      <div className="ml-auto flex items-center gap-1">
        <NotificationBell />
        <ThemeToggle />
      </div>
    </header>
  );
}

function CurrentSectionTitle() {
  const pathname = usePathname();
  return <SectionTitle title={findNavItem(pathname)?.label ?? DEFAULT_TITLE} />;
}

function SectionTitle({ title }: { title: string }) {
  return <h1 className="text-sm font-medium">{title}</h1>;
}
