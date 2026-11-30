import type { MemberRole, SpecVersionStatus } from "@/api/generated/models";

/** Review status of a version: label and its status colour tokens (globals.css). */
export const VERSION_STATUSES: Record<SpecVersionStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-status-draft text-status-draft-foreground" },
  in_review: { label: "In review", className: "bg-status-review text-status-review-foreground" },
  approved: { label: "Approved", className: "bg-status-approved text-status-approved-foreground" },
  changes_requested: {
    label: "Changes requested",
    className: "bg-status-changes text-status-changes-foreground",
  },
};

/** Status shown for a specification that has no version yet. */
export const NOT_STARTED = "Not started";

export const MEMBER_ROLES: Record<MemberRole, string> = {
  owner: "Owner",
  editor: "Editor",
  reviewer: "Reviewer",
  viewer: "Viewer",
};

/** Each role's colour (`--role-*` tokens in globals.css): a soft tint, text and border in the colour. */
export const MEMBER_ROLE_TINTS: Record<MemberRole, string> = {
  owner: "border-role-owner/30 bg-role-owner/10 text-role-owner",
  editor: "border-role-editor/30 bg-role-editor/10 text-role-editor",
  reviewer: "border-role-reviewer/30 bg-role-reviewer/10 text-role-reviewer",
  viewer: "border-role-viewer/30 bg-role-viewer/10 text-role-viewer",
};

/** What each role can do, in one line (shown when choosing a role, e.g. inviting someone). */
export const MEMBER_ROLE_DESCRIPTIONS: Record<MemberRole, string> = {
  owner: "Everything, including inviting people and deleting",
  editor: "Writes and changes the content",
  reviewer: "Reads, comments and reviews",
  viewer: "Reads and exports",
};
