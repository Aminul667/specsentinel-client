import { describe, expect, it } from "vitest";

import type { SpecSummary } from "@/api/generated/models";
import { cardsFor } from "./cards";
import { specToContinue } from "./components/QuickLinksCard";
import { quickLinksFor } from "./quickLinks";

// Each account role's platform permissions, as /auth/me gives them (the server's role table)
const USER: string[] = [];
const ADMIN = ["admin:view", "users:manage"];
const SUPER_ADMIN = ["admin:view", "roles:manage", "users:manage"];

const ids = (cards: { id: string }[]) => cards.map((card) => card.id);

describe("the dashboard for each account role", () => {
  it("shows a user only their own work", () => {
    const { platform, work } = cardsFor(USER);
    expect(platform).toEqual([]);
    expect(ids(work)).toEqual([
      "my-stats",
      "invitations",
      "waiting-reviews",
      "recent-specs",
      "quick-links",
      "recent-activity",
      "projects",
    ]);
  });

  it("shows admins the platform first, then their own work", () => {
    const { platform, work } = cardsFor(ADMIN);
    expect(ids(platform)).toEqual(["platform-stats", "signups", "new-users"]);
    expect(ids(work)).toEqual(ids(cardsFor(USER).work));
  });

  it("follows permissions, not role names: a role with only admin:view gets no user list", () => {
    expect(ids(cardsFor(["admin:view"]).platform)).toEqual(["platform-stats", "signups"]);
  });

  it("gives each role its quick links", () => {
    const labels = (permissions: string[]) => quickLinksFor(permissions).map((link) => link.label);
    expect(labels(USER)).toEqual(["All projects", "Your profile"]);
    expect(labels(ADMIN)).toEqual(["All projects", "Your profile", "Manage users", "Blocked users"]);
    expect(labels(SUPER_ADMIN)).toEqual([...labels(ADMIN), "Manage admins"]);
  });
});

describe("specToContinue", () => {
  const spec = (id: string, currentStatus: SpecSummary["currentStatus"], permissions = ["view", "edit"]) =>
    ({ id, currentStatus, permissions }) as SpecSummary;

  it("is the latest one you can still work on", () => {
    expect(specToContinue([spec("a", "approved"), spec("b", "in_review"), spec("c", "draft")])?.id).toBe("c");
    expect(specToContinue([spec("a", null)])?.id).toBe("a");
    expect(specToContinue([spec("a", "changes_requested")])?.id).toBe("a");
  });

  it("skips what you can't edit, and is nothing when there's none", () => {
    expect(specToContinue([spec("a", "draft", ["view"])])).toBeUndefined();
    expect(specToContinue([])).toBeUndefined();
  });
});
