/**
 * How comments look by state, shared by the cell markers, the Comments button and the threads.
 * Open ones are issues still to fix (the "changes requested" red); resolved ones are teal.
 */
export const OPEN_BADGE = "bg-status-changes text-status-changes-foreground";
export const RESOLVED_BADGE = "bg-info text-info-foreground";
/** An open thread's card: the same light red as the open-comment badges. */
export const OPEN_THREAD = "border-status-changes-foreground/25 bg-status-changes";
