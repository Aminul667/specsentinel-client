import { FolderKanban, type LucideIcon, ShieldCheck, ShieldOff, UserCog, Users } from "lucide-react";

import { allowed } from "./allowed";

export type QuickLink = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** A platform permission needed to see it. */
  requires?: string;
};

/** The dashboard's fixed quick links, in order (New project and Continue setup come first). */
export const QUICK_LINKS: QuickLink[] = [
  { label: "All projects", href: "/projects", icon: FolderKanban },
  { label: "Your profile", href: "/settings/profile", icon: UserCog },
  { label: "Manage users", href: "/admin/users", icon: Users, requires: "users:manage" },
  { label: "Blocked users", href: "/admin/users?status=blocked", icon: ShieldOff, requires: "users:manage" },
  { label: "Manage admins", href: "/admin/users?role=admin", icon: ShieldCheck, requires: "roles:manage" },
];

/** The quick links someone with these platform permissions sees. */
export function quickLinksFor(permissions: readonly string[]): QuickLink[] {
  return QUICK_LINKS.filter((link) => allowed(link.requires, permissions));
}
