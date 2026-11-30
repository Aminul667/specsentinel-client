import { BookOpen, FolderKanban, LayoutDashboard, Library, type LucideIcon, Settings, Users } from "lucide-react";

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
  /** Sub-pages, listed under it in a collapsible list. */
  children?: { label: string; href: string }[];
};

/** The settings pages, each its own route (/settings/<slug>); /settings opens the first. */
export const SETTINGS_PAGES = [
  { slug: "profile", label: "Profile" },
  { slug: "password", label: "Password" },
  { slug: "sign-in", label: "Sign-in methods" },
  { slug: "mention-emails", label: "Mention emails" },
] as const;
export type SettingsPage = (typeof SETTINGS_PAGES)[number]["slug"];
export const settingsHref = (page: SettingsPage) => `/settings/${page}`;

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
    items: [
      {
        label: "Settings",
        href: "/settings",
        icon: Settings,
        children: SETTINGS_PAGES.map(({ slug, label }) => ({ label, href: settingsHref(slug) })),
      },
      { label: "Guide", href: "/guide", icon: BookOpen },
    ],
  },
  {
    label: "Administration",
    items: [{ label: "Users", href: "/admin/users", icon: Users, permission: "users:manage" }],
  },
];

const underPath = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Whether a nav item is the current section (its own path or one it also covers). */
export function isNavItemActive(item: AppNavItem, pathname: string): boolean {
  return [item.href, ...(item.alsoMatches ?? [])].some((prefix) => underPath(pathname, prefix));
}

/** The nav item for a path (for the page title in the top bar). */
export function findNavItem(pathname: string): AppNavItem | undefined {
  return APP_NAV.flatMap((group) => group.items).find((item) => isNavItemActive(item, pathname));
}
