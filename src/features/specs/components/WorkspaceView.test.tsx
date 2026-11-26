import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { MyWorkspaceRead, SpecVersionRead } from "@/api/generated/models";
import { WorkspaceView } from "./WorkspaceView";

let status: SpecVersionRead["status"] = "approved";
const update = vi.fn();
vi.mock("next/navigation", () => ({ useParams: () => ({ specId: "s1", version: "2" }) }));
vi.mock("@/api/generated/endpoints/specs/specs", () => ({
  useSpecsGetVersion: () => ({
    isPending: false,
    isError: false,
    data: {
      number: 2,
      label: "SPEC-1001-PPK-v2",
      status,
      spec: {
        id: "s1",
        identifier: "SPEC-1001-PPK",
        project: { id: "p1", code: "BX-100" },
        study: { id: "st1", number: "1001" },
      },
      columns: [{ id: "var", name: "Variable", type: "text", options: [], locked: false, width: null }],
      rows: [
        { id: "r1", values: { var: "ID" } },
        { id: "r2", values: { var: "TIME" } },
        { id: "r3", values: { var: "DV" } },
      ],
    },
  }),
}));
const workspace: MyWorkspaceRead = {
  marks: [{ rowId: "r1", status: "done", color: "sky", note: "Checked", updatedAt: "2026-11-26T10:00:00Z" }],
  counts: { todo: 2, inProgress: 0, done: 1, blocked: 0, total: 3 },
  copiedFrom: 1,
};
vi.mock("@/api/generated/endpoints/programming/programming", () => ({
  getProgrammingGetMyWorkspaceQueryKey: () => ["workspace"],
  useProgrammingGetMyWorkspace: () => ({ isPending: false, isError: false, data: workspace }),
  useProgrammingUpdateMyMarks: () => ({ mutateAsync: update, isPending: false }),
}));

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WorkspaceView />
    </QueryClientProvider>,
  );

describe("WorkspaceView", () => {
  it("shows your marks on an approved version's table", async () => {
    status = "approved";
    renderView();
    expect(screen.getByText("1 of 3", { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/Carried over from your workspace on v1/)).toBeInTheDocument();
    const first = screen.getByRole("row", { name: /ID/ });
    expect(first).toHaveClass("bg-mark-sky/20");
    // No status or note columns: an indicator by the row's number opens them
    expect(screen.queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();
    const indicator = within(first).getByRole("button", { name: "Row 1: Done, with a note" });
    // To do without a note: just the number
    expect(within(screen.getByRole("row", { name: /TIME/ })).queryByRole("button")).not.toBeInTheDocument();
    await userEvent.click(indicator);
    const popover = await screen.findByRole("dialog");
    expect(popover).toHaveTextContent("Done");
    expect(popover).toHaveTextContent("Checked");
    // Opening it doesn't select the row
    expect(screen.queryByText("1 row selected")).not.toBeInTheDocument();
  });

  it("selects rows: one by click, a range with Shift", async () => {
    status = "approved";
    renderView();
    await userEvent.click(screen.getByRole("row", { name: /ID/ }));
    expect(screen.getByText("1 row selected")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("row", { name: /DV/ }));
    await user.keyboard("{/Shift}");
    expect(screen.getByText("3 rows selected")).toBeInTheDocument();
    // Only the rows marked Done
    await userEvent.click(screen.getByRole("button", { name: /^Done/ }));
    expect(screen.getAllByRole("row")).toHaveLength(2); // the header and ID
  });

  it("explains that only approved versions have one", () => {
    status = "draft";
    renderView();
    expect(screen.getByText("Only approved versions have a workspace")).toBeInTheDocument();
  });
});
