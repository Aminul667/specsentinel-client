import type { ProjectStatus } from "@/api/generated/models";

/** Each status of a project or a study: its label and colour (theme tokens). */
export const PROJECT_STATUSES: Record<ProjectStatus, { label: string; className: string }> = {
  ongoing: { label: "Ongoing", className: "bg-primary/10 text-primary" },
  completed: { label: "Completed", className: "bg-status-approved text-status-approved-foreground" },
  reopened: { label: "Re-opened", className: "bg-status-review text-status-review-foreground" },
};
export const PROJECT_STATUS_ORDER: ProjectStatus[] = ["ongoing", "completed", "reopened"];

/** What has the status. */
export type StatusOf = "project" | "study";

/** What clicking the status does: completes an ongoing or re-opened one, re-opens a completed one. */
export function nextStatus(status: ProjectStatus): ProjectStatus {
  return status === "completed" ? "reopened" : "completed";
}

// What completing one locks
const INSIDE: Record<StatusOf, string> = {
  project: "its studies, specifications, versions, reviews and comments",
  study: "its specifications, versions, reviews and comments",
};

/** The confirmation for that change: its title, what it means, and its button. */
export function statusChangeText(name: string, to: ProjectStatus, what: StatusOf = "project") {
  return to === "completed"
    ? {
        title: `Mark ${name} as completed?`,
        text: `It becomes read-only for everyone: ${INSIDE[what]} can't change until you re-open it.`,
        action: "Mark as completed",
      }
    : {
        title: `Re-open ${name}?`,
        text: "Everyone can make changes again, as their role allows.",
        action: `Re-open ${what}`,
      };
}
