import type { MemberRole, SpecVersionStatus } from "@/api/generated/models";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { MEMBER_ROLES, NOT_STARTED, VERSION_STATUSES } from "../labels";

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

/** The user's role on a project, study or specification ("Limited access": they only navigate through it). */
export function RoleBadge({ role }: { role: MemberRole | null | undefined }) {
  return <Badge variant="outline">{role ? MEMBER_ROLES[role] : "Limited access"}</Badge>;
}
