/** The version page's tabs, in order; the open one is in the URL (?tab=…, none for the first). */
export const VERSION_TABS = [
  { id: "specification", label: "Specification" },
  { id: "datasets", label: "Datasets" },
  { id: "reviews", label: "Review history" },
  { id: "programmers", label: "Programmers" },
] as const;
export type VersionTab = (typeof VERSION_TABS)[number]["id"];

/** Why a tab can't be opened on this version, or null if it can. */
export function tabUnavailableReason(tab: VersionTab, approved: boolean): string | null {
  return tab === "programmers" && !approved ? "Only approved versions have programmers" : null;
}

/** The tab to show for the URL's ?tab=: the first one when it's missing, unknown or unavailable. */
export function currentTab(param: string | null, approved: boolean): VersionTab {
  const tab = VERSION_TABS.find((item) => item.id === param)?.id;
  return tab && !tabUnavailableReason(tab, approved) ? tab : "specification";
}

/** The URL's query for a tab (the first tab needs none). */
export function tabQuery(tab: VersionTab): string {
  return tab === "specification" ? "" : `?tab=${tab}`;
}
