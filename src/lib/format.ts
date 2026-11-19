const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** "19 Nov 2026". Deterministic (no "x minutes ago"), so it's safe while rendering. */
export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

/** "19 Nov 2026, 16:20" */
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}
