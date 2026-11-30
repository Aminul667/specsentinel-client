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

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** A calendar day ("2026-11-30") as "30 Nov", the same wherever you are. */
export function formatDay(isoDate: string): string {
  return DAY.format(new Date(`${isoDate}T00:00:00Z`));
}

/** "19 Nov 2026, 16:20" */
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

/**
 * The name to greet someone by: the first word of their name, skipping a short abbreviation
 * in front ("Md. Aminul Islam" → "Aminul", "Dr. Ann Lee" → "Ann").
 */
export function firstNameOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.find((word) => !/^\p{L}{1,3}\.$/u.test(word)) ?? words[0] ?? name;
}
