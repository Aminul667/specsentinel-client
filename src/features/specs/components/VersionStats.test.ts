import { describe, expect, it } from "vitest";

import type { AssignmentRead, StatusCounts } from "@/api/generated/models";
import { programmingText } from "./VersionStats";

const person = (userId: string) => ({ userId, name: userId, email: `${userId}@example.com`, imageUrl: null });
const counts = (done: number): StatusCounts => ({ todo: 10 - done, inProgress: 0, done, blocked: 0, total: 10 });
const assigned = (userId: string, role: AssignmentRead["role"], done: number | null): AssignmentRead => ({
  person: person(userId),
  role,
  assignedAt: "2026-11-28T10:00:00Z",
  counts: done === null ? null : counts(done),
});

describe("programming statistic", () => {
  it("shows the slowest main programmer's progress to owners", () => {
    expect(
      programmingText([
        assigned("ann", "main_programmer", 7),
        assigned("ben", "main_programmer", 4),
        assigned("cleo", "qc_programmer", 1),
      ]),
    ).toBe("4 of 10 done");
  });

  it("shows who's assigned when the counts are hidden or there's no main programmer", () => {
    expect(programmingText([])).toBe("Nobody assigned");
    expect(programmingText([assigned("ann", "main_programmer", null), assigned("ben", "qc_programmer", null)])).toBe(
      "2 assigned",
    );
    expect(programmingText([assigned("cleo", "qc_programmer", 3)])).toBe("1 assigned");
  });
});
