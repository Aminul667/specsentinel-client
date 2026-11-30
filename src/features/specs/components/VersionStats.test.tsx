import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AssignmentRead, SpecVersionRead, StatusCounts } from "@/api/generated/models";
import { assignedText, ProgrammingProgress, slowestMainProgress, VersionStats } from "./VersionStats";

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

describe("programming progress", () => {
  it("is the slowest main programmer's, for owners", () => {
    const progress = slowestMainProgress([
      assigned("ann", "main_programmer", 7),
      assigned("ben", "main_programmer", 4),
      assigned("cleo", "qc_programmer", 1),
    ]);
    expect(progress?.done).toBe(4);
  });

  it("isn't shown without counts or a main programmer; who's assigned instead", () => {
    expect(slowestMainProgress([assigned("ann", "main_programmer", null)])).toBeNull();
    expect(slowestMainProgress([assigned("cleo", "qc_programmer", 3)])).toBeNull();
    expect(assignedText([])).toBe("Nobody assigned yet");
    expect(assignedText([assigned("ann", "main_programmer", null), assigned("ben", "qc_programmer", null)])).toBe(
      "2 assigned",
    );
  });
});

describe("VersionStats", () => {
  const version = (status: SpecVersionRead["status"]) =>
    ({
      spec: { id: "s1" },
      number: 2,
      status,
      rows: [{}, {}, {}],
      columns: [{}, {}, {}, {}, {}],
      sources: [{}, {}],
    }) as unknown as SpecVersionRead;
  const card = (label: string) => within(screen.getByLabelText("Statistics")).getByText(label).closest("div");

  it("shows four statistics", () => {
    render(<VersionStats version={version("approved")} openThreads={4} />);
    expect(card("Variables")).toHaveTextContent("3");
    expect(card("Columns")).toHaveTextContent("5");
    expect(card("Source datasets")).toHaveTextContent("2");
    expect(card("Open comments")).toHaveTextContent("4");
    expect(screen.queryByText("Programming")).not.toBeInTheDocument(); // it's under the quick links
  });
});

describe("ProgrammingProgress", () => {
  const approved = { spec: { id: "s1" }, number: 2, status: "approved" } as unknown as SpecVersionRead;

  it("shows the main programmers' progress bar to owners", () => {
    assignments = [assigned("ann", "main_programmer", 0)];
    render(<ProgrammingProgress version={approved} />);
    expect(screen.getByLabelText("Programming")).toHaveTextContent("0 of 10 done");
    expect(screen.getByRole("img", { name: /0 of 10 done/ })).toBeInTheDocument(); // the bar
  });

  it("shows who's assigned when there's no progress to show", () => {
    assignments = [];
    render(<ProgrammingProgress version={approved} />);
    expect(screen.getByLabelText("Programming")).toHaveTextContent("Nobody assigned yet");
  });
});
