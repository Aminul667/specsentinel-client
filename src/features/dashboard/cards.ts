import type { ComponentType } from "react";

import { allowed } from "./allowed";
import { InvitationsCard } from "./components/InvitationsCard";
import { MyStatsCard } from "./components/MyStatsCard";
import { NewUsersCard } from "./components/NewUsersCard";
import { PlatformStatsCard } from "./components/PlatformStatsCard";
import { ProjectsCard } from "./components/ProjectsCard";
import { QuickLinksCard } from "./components/QuickLinksCard";
import { RecentActivityCard } from "./components/RecentActivityCard";
import { RecentSpecsCard } from "./components/RecentSpecsCard";
import { SignupsCard } from "./components/SignupsCard";
import { WaitingReviewsCard } from "./components/WaitingReviewsCard";

export type DashboardSection = "platform" | "work";

export type DashboardCardDef = {
  id: string;
  section: DashboardSection;
  /** A platform permission needed to see it (from /auth/me); none: everyone. */
  requires?: string;
  /** Width on large screens: the whole row, two thirds or one third. */
  width: "full" | "wide" | "narrow";
  Card: ComponentType;
};

/**
 * Every dashboard card, in order. Each account role sees the cards its permissions allow, so a
 * new role needs no change here: the server's role table decides. A card loads its own data,
 * so a card that isn't shown is never loaded. (The API checks every request anyway.)
 */
export const DASHBOARD_CARDS: DashboardCardDef[] = [
  { id: "platform-stats", section: "platform", requires: "admin:view", width: "full", Card: PlatformStatsCard },
  { id: "signups", section: "platform", requires: "admin:view", width: "wide", Card: SignupsCard },
  { id: "new-users", section: "platform", requires: "users:manage", width: "narrow", Card: NewUsersCard },
  { id: "my-stats", section: "work", width: "full", Card: MyStatsCard },
  // These two show only when there's something to act on
  { id: "invitations", section: "work", width: "full", Card: InvitationsCard },
  { id: "waiting-reviews", section: "work", width: "full", Card: WaitingReviewsCard },
  { id: "recent-specs", section: "work", width: "wide", Card: RecentSpecsCard },
  { id: "quick-links", section: "work", width: "narrow", Card: QuickLinksCard },
  { id: "recent-activity", section: "work", width: "wide", Card: RecentActivityCard },
  { id: "projects", section: "work", width: "narrow", Card: ProjectsCard },
];

/** The cards someone with these platform permissions sees, by section, in order. */
export function cardsFor(permissions: readonly string[], cards: readonly DashboardCardDef[] = DASHBOARD_CARDS) {
  const shown = cards.filter((card) => allowed(card.requires, permissions));
  return {
    platform: shown.filter((card) => card.section === "platform"),
    work: shown.filter((card) => card.section === "work"),
  };
}
