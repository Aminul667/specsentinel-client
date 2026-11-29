"use client";

import { ChevronRight, ChevronsUpDown, House, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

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
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { APP_NAV, type AppNavGroup, type AppNavItem, isNavItemActive } from "./navigation";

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
      <SidebarHeader className="h-(--topbar-height) justify-center border-b">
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
                const { label, href, icon: Icon, soon } = item;
                if (item.children) return <CollapsibleNavItem key={href} item={item} pathname={pathname} />;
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

/**
 * A nav item with sub-pages (Settings): its row opens and closes their list (chevron), open at
 * first while on one of them; each sub-page is highlighted on its own route. With the sidebar
 * down to icons, the row is a plain link (to the first sub-page).
 */
function CollapsibleNavItem({ item, pathname }: { item: AppNavItem; pathname: string | null }) {
  const { label, href, icon: Icon, children = [] } = item;
  const { state, isMobile } = useSidebar();
  const active = pathname ? isNavItemActive(item, pathname) : false;
  // Opened or closed by hand; until then, open while on one of its pages
  const [toggled, setToggled] = useState<boolean | null>(null);

  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={label} isActive={active}>
          <Link href={href}>
            <Icon aria-hidden />
            <span>{label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible asChild open={toggled ?? active} onOpenChange={setToggled} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={label} isActive={active}>
            <Icon aria-hidden />
            <span>{label}</span>
            <ChevronRight
              aria-hidden
              className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 motion-reduce:transition-none"
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {children.map((child) => (
              <SidebarMenuSubItem key={child.href}>
                <SidebarMenuSubButton asChild isActive={pathname === child.href}>
                  <Link href={child.href}>{child.label}</Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
