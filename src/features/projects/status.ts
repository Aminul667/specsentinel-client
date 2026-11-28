import type { ProjectStatus } from "@/api/generated/models";

/** Each project status: its label and colour (theme tokens). */
export const PROJECT_STATUSES: Record<ProjectStatus, { label: string; className: string }> = {
  ongoing: { label: "Ongoing", className: "bg-primary/10 text-primary" },
  completed: { label: "Completed", className: "bg-status-approved text-status-approved-foreground" },
  reopened: { label: "Re-opened", className: "bg-status-review text-status-review-foreground" },
};
export const PROJECT_STATUS_ORDER: ProjectStatus[] = ["ongoing", "completed", "reopened"];

/** What clicking the status does: completes an ongoing or re-opened project, re-opens a completed one. */
export function nextStatus(status: ProjectStatus): ProjectStatus {
  return status === "completed" ? "reopened" : "completed";
}

/** The confirmation for that change: its title, what it means, and its button. */
export function statusChangeText(code: string, to: ProjectStatus) {
  return to === "completed"
    ? {
        title: `Mark ${code} as completed?`,
        text: "It becomes read-only for everyone: its studies, specifications, versions, reviews and comments can't change until you re-open it.",
        action: "Mark as completed",
      }
    : {
        title: `Re-open ${code}?`,
        text: "Everyone can make changes again, as their role allows.",
        action: "Re-open project",
      };
}
