import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AssignmentRead, SpecVersionRead, StatusCounts } from "@/api/generated/models";
import { programmingText, VersionStats } from "./VersionStats";

let assignments: AssignmentRead[] = [];
vi.mock("@/api/generated/endpoints/programming/programming", () => ({
  useProgrammingListAssignments: () => ({ data: assignments }),
}));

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

describe("VersionStats", () => {
  const version = (status: SpecVersionRead["status"]) =>
    ({
      spec: { id: "s1" },
      number: 2,
      label: "SPEC-1001-PPK-v2",
      status,
      rows: [{}, {}, {}],
      columns: [{}, {}, {}, {}, {}],
    }) as unknown as SpecVersionRead;

  it("shows the name as the page's heading, the status, and the numbers as tiles", () => {
    assignments = [assigned("ann", "main_programmer", 0)];
    render(<VersionStats version={version("approved")} openThreads={4} titleId="version-title" />);
    expect(screen.getByRole("heading", { name: "SPEC-1001-PPK-v2" })).toHaveAttribute("id", "version-title");
    expect(screen.getByText("Approved")).toBeInTheDocument();
    const stats = screen.getByLabelText("Statistics");
    const tile = (label: string) => within(stats).getByText(label).closest("div");
    expect(within(stats).getAllByRole("definition")).toHaveLength(6); // three by two
    expect(tile("Variables")).toHaveTextContent("3");
    expect(tile("Columns")).toHaveTextContent("5");
    expect(tile("Open comments")).toHaveTextContent("4");
    expect(tile("Programming")).toHaveTextContent("0 of 10 done");
  });

  it("keeps the programming tile empty before the version is approved", () => {
    render(<VersionStats version={version("draft")} openThreads={0} titleId="version-title" />);
    expect(screen.getByText("Programming").closest("div")).toHaveTextContent("—");
    expect(screen.getByTitle("Only approved versions have programmers")).toBeInTheDocument();
  });
});
