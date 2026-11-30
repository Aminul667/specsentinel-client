import { Crown, type LucideIcon, ShieldCheck, User } from "lucide-react";

import type { CurrentUser, PlatformRole, UserRead } from "@/api/generated/models";

/** Account roles as shown in the admin area, highest first. */
export const PLATFORM_ROLES: Record<PlatformRole, { label: string; icon: LucideIcon }> = {
  super_admin: { label: "Super admin", icon: Crown },
  admin: { label: "Admin", icon: ShieldCheck },
  user: { label: "User", icon: User },
};
export const PLATFORM_ROLE_ORDER: PlatformRole[] = ["super_admin", "admin", "user"];

export type UserActions = {
  block: boolean;
  unblock: boolean;
  resendVerification: boolean;
  changeRole: boolean;
};

/**
 * What the signed-in admin may do to a user, as the API allows it (it checks again): never to
 * themselves; blocking or unblocking an admin and changing roles need roles:manage (super
 * admins); resending verification only to someone active and unverified. The API also keeps
 * the last super admin, which only it can tell.
 */
export function userActions(actor: Pick<CurrentUser, "id" | "permissions">, user: UserRead): UserActions {
  const none = { block: false, unblock: false, resendVerification: false, changeRole: false };
  if (actor.id === user.id || !actor.permissions.includes("users:manage")) return none;
  const managesAdmins = actor.permissions.includes("roles:manage");
  const canSetStatus = user.platformRole === "user" || managesAdmins;
  return {
    block: canSetStatus && user.status === "active",
    unblock: canSetStatus && user.status === "blocked",
    resendVerification: user.status === "active" && !user.emailVerified,
    changeRole: managesAdmins,
  };
}
