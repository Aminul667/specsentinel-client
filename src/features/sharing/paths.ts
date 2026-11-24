import type { InvitationAccepted, ShareScope } from "@/api/generated/models";
import { safeRedirectPath } from "@/lib/auth/redirect";

/** Where a shared project, study or specification is in the app: `${PLACE_PATH[scope]}/${id}`. */
export const PLACE_PATH: Record<ShareScope, string> = { project: "/projects", study: "/studies", spec: "/specs" };

/** Where to go after accepting an invitation: the version to review, or the place itself. */
export function acceptedPath(accepted: InvitationAccepted): string {
  return safeRedirectPath(accepted.path, `${PLACE_PATH[accepted.scope]}/${accepted.scopeId}`);
}
