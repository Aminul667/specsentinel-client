import type { DatasetType, MemberRole, SpecVersionStatus } from "@/api/generated/models";

/** How each dataset type is named in the UI (the code appears in identifiers: SPEC-1001-PPK). */
export const DATASET_TYPES: Record<DatasetType, { label: string; description: string }> = {
  PPK: { label: "PopPK", description: "Population pharmacokinetic analysis dataset" },
  PKPD: { label: "PK/PD", description: "Pharmacokinetic/pharmacodynamic analysis dataset" },
  ER: { label: "Exposure–response", description: "Exposure–response (efficacy or safety) analysis dataset" },
  OTH: { label: "Other", description: "Any other NONMEM analysis dataset" },
};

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

/** What each role can do, in one line (shown when choosing a role, e.g. inviting someone). */
export const MEMBER_ROLE_DESCRIPTIONS: Record<MemberRole, string> = {
  owner: "Everything, including inviting people and deleting",
  editor: "Writes and changes the content",
  reviewer: "Reads, comments and reviews",
  viewer: "Reads and exports",
};
