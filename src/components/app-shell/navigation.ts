import { FolderKanban, LayoutDashboard, Library, type LucideIcon, Settings, Users } from "lucide-react";

export type AppNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Page not built yet: shown disabled with a "Soon" badge. */
  soon?: boolean;
  /** Only shown to users with this platform permission (from /auth/me). */
  permission?: string;
  /** Other path prefixes that belong to this item (it stays highlighted there). */
  alsoMatches?: string[];
};

export type AppNavGroup = { label: string; items: AppNavItem[] };

/** Sidebar navigation for the signed-in area. Remove `soon` as pages are built. */
export const APP_NAV: AppNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      {
        label: "Projects",
        href: "/projects",
        icon: FolderKanban,
        alsoMatches: ["/studies", "/specs"],
      },
      { label: "Library", href: "/library", icon: Library, soon: true },
    ],
  },
  {
    label: "Account",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
  {
    label: "Admin",
    items: [{ label: "Users", href: "/admin/users", icon: Users, soon: true, permission: "users:manage" }],
  },
];

const underPath = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Whether a nav item is the current section (its own path or one it also covers). */
export function isNavItemActive(item: AppNavItem, pathname: string): boolean {
  return [item.href, ...(item.alsoMatches ?? [])].some((prefix) => underPath(pathname, prefix));
}

/** The nav item for a path (for the page title in the top bar). */
export function findNavItem(pathname: string): AppNavItem | undefined {
  return APP_NAV.flatMap((group) => group.items).find((item) => isNavItemActive(item, pathname));
}
