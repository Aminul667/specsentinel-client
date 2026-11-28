"use client";

import { ChevronsUpDown, House, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import type { CurrentUser } from "@/api/generated/models";
import { Logo } from "@/components/shared/Logo";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { APP_NAV, type AppNavGroup, isNavItemActive } from "./navigation";

/**
 * Sidebar of the signed-in area. Collapses to icons on desktop; a slide-in panel on
 * phones. `user` is undefined while loading: permission-gated items stay hidden and
 * the footer shows a placeholder.
 */
export function AppSidebar({ user }: { user?: CurrentUser }) {
  const groups = APP_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || (user?.permissions.includes(item.permission) ?? false)),
  })).filter((group) => group.items.length > 0);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b">
        <Logo className="px-1 group-data-[collapsible=icon]:px-0 [&>span]:group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>

      <SidebarContent>
        {/* Which item is highlighted depends on the URL, unknown while prerendering
            dynamic routes: the fallback shows the same links without a highlight. */}
        <Suspense fallback={<NavGroups groups={groups} pathname={null} />}>
          <CurrentNavGroups groups={groups} />
        </Suspense>
      </SidebarContent>

      <SidebarFooter className="border-t">
        {user ? <SidebarUser user={user} /> : <SidebarMenuSkeleton showIcon />}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function CurrentNavGroups({ groups }: { groups: AppNavGroup[] }) {
  const pathname = usePathname();
  return <NavGroups groups={groups} pathname={pathname} />;
}

function NavGroups({ groups, pathname }: { groups: AppNavGroup[]; pathname: string | null }) {
  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const { label, href, icon: Icon, soon, children } = item;
                return (
                  <SidebarMenuItem key={href}>
                    {soon ? (
                      <>
                        <SidebarMenuButton aria-disabled tooltip={`${label} (coming soon)`} className="opacity-60">
                          <Icon aria-hidden />
                          <span>{label}</span>
                        </SidebarMenuButton>
                        <SidebarMenuBadge className="text-[0.65rem] text-muted-foreground">Soon</SidebarMenuBadge>
                      </>
                    ) : (
                      <SidebarMenuButton
                        asChild
                        tooltip={label}
                        isActive={pathname ? isNavItemActive(item, pathname) : false}
                      >
                        <Link href={href}>
                          <Icon aria-hidden />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    )}
                    {/* Sub-items, e.g. the settings page's sections (hidden when the sidebar is icons only) */}
                    {children && (
                      <SidebarMenuSub>
                        {children.map((child) => (
                          <SidebarMenuSubItem key={child.href}>
                            <SidebarMenuSubButton asChild>
                              <Link href={child.href}>{child.label}</Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}

function SidebarUser({ user }: { user: CurrentUser }) {
  const logout = useLogout();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label={`Account menu for ${user.name}`}>
              <UserAvatar user={user} />
              {/* Collapsed to icons, only the avatar shows */}
              <span className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate text-sm font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </span>
              <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
            <DropdownMenuLabel className="grid gap-0.5">
              <span className="truncate font-medium text-foreground">{user.name}</span>
              <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings aria-hidden />
                Account settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/">
                <House aria-hidden />
                SpecSentinel home
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => logout.mutate()} disabled={logout.isPending}>
              <LogOut aria-hidden />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
