import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
  useProgrammingGetMyWorkspace: () => ({ isPending: false, isError: false, data: workspace }),
  getProgrammingGetMyWorkspaceQueryKey: () => ["workspace"],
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
    expect(within(first).getByRole("checkbox")).not.toBeChecked();
  });

  it("selects rows: one by click, a range with Shift", async () => {
    status = "approved";
    renderView();
    const checked = () =>
      screen.getAllByRole("checkbox", { name: /Select row/ }).filter((box) => box.dataset.state === "checked");
    await userEvent.click(screen.getByRole("row", { name: /ID/ }));
    expect(checked()).toHaveLength(1);
    const user = userEvent.setup();
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("row", { name: /DV/ }));
    await user.keyboard("{/Shift}");
    expect(checked()).toHaveLength(3);
  });

  describe("the right-click menu", () => {
    beforeEach(() => update.mockReset().mockResolvedValue(workspace));
    const checked = () =>
      screen.getAllByRole("checkbox", { name: /Select row/ }).filter((box) => box.dataset.state === "checked");

    it("selects the row it opens on, and sets its status", async () => {
      status = "approved";
      renderView();
      fireEvent.contextMenu(screen.getByRole("row", { name: /TIME/ }));
      const menu = await screen.findByRole("menu");
      expect(menu).toHaveTextContent("1 row selected");
      expect(checked()).toHaveLength(1);
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Status" }));
      await userEvent.click(await screen.findByRole("menuitemradio", { name: "Done" }));
      expect(update).toHaveBeenCalledWith({ specId: "s1", number: 2, data: { rowIds: ["r2"], status: "done" } });
    });

    it("acts on every selected row at once", async () => {
      status = "approved";
      renderView();
      await userEvent.click(screen.getByRole("row", { name: /ID/ }));
      await userEvent.click(screen.getByRole("row", { name: /DV/ }));
      fireEvent.contextMenu(screen.getByRole("row", { name: /DV/ }));
      const menu = await screen.findByRole("menu");
      expect(menu).toHaveTextContent("2 rows selected");
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Colour" }));
      await userEvent.click(await screen.findByRole("menuitem", { name: "teal" }));
      expect(update).toHaveBeenCalledWith({ specId: "s1", number: 2, data: { rowIds: ["r1", "r3"], color: "teal" } });
    });

    it("writes one note for the selected rows", async () => {
      status = "approved";
      renderView();
      fireEvent.contextMenu(screen.getByRole("row", { name: /TIME/ }));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Add note…" }));
      const dialog = await screen.findByRole("dialog", { name: "Note on this row" });
      await userEvent.type(within(dialog).getByLabelText("Note"), "Check the units");
      await userEvent.click(within(dialog).getByRole("button", { name: "Save note" }));
      expect(update).toHaveBeenCalledWith({
        specId: "s1",
        number: 2,
        data: { rowIds: ["r2"], note: "Check the units" },
      });
    });

    it("keeps status colours away from custom colours", async () => {
      status = "approved";
      renderView();
      fireEvent.contextMenu(screen.getByRole("row", { name: /TIME/ }));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Colour" }));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Custom colour…" }));
      const dialog = await screen.findByRole("dialog", { name: "Colour this row" });
      fireEvent.input(within(dialog).getByLabelText("Colour"), { target: { value: "#22c55e" } });
      await userEvent.click(within(dialog).getByRole("button", { name: "Use this colour" }));
      expect(await within(dialog).findByText(/Too close to Done/)).toBeInTheDocument();
      expect(update).not.toHaveBeenCalled();
    });
  });

  it("explains that only approved versions have one", () => {
    status = "draft";
    renderView();
    expect(screen.getByText("Only approved versions have a workspace")).toBeInTheDocument();
  });
});
