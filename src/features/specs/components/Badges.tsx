import type { InnerAccessRead, MemberRole, SpecVersionStatus } from "@/api/generated/models";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { MEMBER_ROLE_TINTS, MEMBER_ROLES, NOT_STARTED, VERSION_STATUSES } from "../labels";

/** Review status of a specification version, in its status colour ("Not started" before v1). */
export function SpecStatusBadge({ status, className }: { status: SpecVersionStatus | null; className?: string }) {
  if (!status) {
    return (
      <Badge variant="outline" className={cn("text-muted-foreground", className)}>
        {NOT_STARTED}
      </Badge>
    );
  }
  const info = VERSION_STATUSES[status];
  return <Badge className={cn(info.className, className)}>{info.label}</Badge>;
}

/** Joins places for a sentence: "A", "A and B", "A, B, C and 2 more". */
function listPlaces(places: string[], shown = 3) {
  if (places.length === 1) return places[0];
  if (places.length <= shown) return `${places.slice(0, -1).join(", ")} and ${places.at(-1)}`;
  return `${places.slice(0, shown).join(", ")} and ${places.length - shown} more`;
}

/** Why someone with access only inside a project or study sees it, e.g.
 * "You're a reviewer on SPEC-1001-PPK only, not on the whole project." */
export function innerAccessNote(access: InnerAccessRead, level: "project" | "study") {
  const role = MEMBER_ROLES[access.role].toLowerCase();
  const article = /^[aeiou]/.test(role) ? "an" : "a";
  return `You're ${article} ${role} on ${listPlaces(access.places)} only, not on the whole ${level}.`;
}

type RoleBadgeProps = {
  role: MemberRole | null | undefined;
  /** For a project or study the user sees only through something inside it: their role there */
  innerAccess?: InnerAccessRead | null;
  level?: "project" | "study";
};

/** The user's role on a project, study or specification. Without a role of their own, the role
 * they have inside it, with a note on hover (and keyboard focus) saying where. */
export function RoleBadge({ role, innerAccess, level = "project" }: RoleBadgeProps) {
  if (role) {
    return (
      <Badge variant="outline" className={MEMBER_ROLE_TINTS[role]}>
        {MEMBER_ROLES[role]}
      </Badge>
    );
  }
  if (!innerAccess) return <Badge variant="outline">Limited access</Badge>;
  const label = MEMBER_ROLES[innerAccess.role];
  const note = innerAccessNote(innerAccess, level);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          tabIndex={0}
          aria-label={`${label}: ${note}`}
          className={cn("cursor-help border-dashed", MEMBER_ROLE_TINTS[innerAccess.role])}
        >
          {label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{note}</TooltipContent>
    </Tooltip>
  );
}
