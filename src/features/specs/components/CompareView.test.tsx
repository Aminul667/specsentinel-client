import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SpecColumn, VersionComparison } from "@/api/generated/models";
import { CompareView } from "./CompareView";

vi.mock("next/navigation", () => ({
  useParams: () => ({ specId: "s1", version: "2" }),
  useSearchParams: () => new URLSearchParams("base=1"),
  useRouter: () => ({ push: vi.fn() }),
}));

const spec = {
  id: "s1",
  identifier: "SPEC-1001-PPK",
  project: { id: "p1", code: "BX-100" },
  study: { id: "st1", number: "1001" },
  versions: [
    { number: 2, label: "SPEC-1001-PPK-v2", rowCount: 3 },
    { number: 1, label: "SPEC-1001-PPK-v1", rowCount: 3 },
  ],
};
const column = (id: string, name: string) =>
  ({
    id,
    name,
    type: "text",
    options: [],
    valuesFrom: "own",
    valuesColumn: null,
    locked: false,
    width: null,
  }) as SpecColumn;

const comparison: VersionComparison = {
  baseNumber: 1,
  baseLabel: "SPEC-1001-PPK-v1",
  number: 2,
  label: "SPEC-1001-PPK-v2",
  summary: {
    rowsAdded: 1,
    rowsRemoved: 1,
    rowsChanged: 1,
    rowsMoved: 0,
    columnsAdded: 0,
    columnsRemoved: 0,
    columnsChanged: 1,
    otherChanges: 1,
  },
  output: [{ field: "datasetLabel", before: null, after: "PopPK dataset" }],
  sources: [],
  columns: [
    { column: column("var", "Variable"), kind: "unchanged", beforeName: null },
    { column: column("lab", "Description"), kind: "changed", beforeName: "Label" },
  ],
  rows: [
    { id: "r1", kind: "unchanged", numberBefore: 1, numberAfter: 1, moved: false, values: { var: "ID" }, changes: [] },
    {
      id: "r2",
      kind: "changed",
      numberBefore: 2,
      numberAfter: 2,
      moved: false,
      values: { var: "AMT", lab: "Dose amount" },
      changes: [{ columnId: "lab", before: "Dose", after: "Dose amount" }],
    },
    { id: "r3", kind: "removed", numberBefore: 3, numberAfter: null, moved: false, values: { var: "DV" }, changes: [] },
    { id: "r4", kind: "added", numberBefore: null, numberAfter: 3, moved: false, values: { var: "CMT" }, changes: [] },
  ],
  texts: [],
};

vi.mock("@/api/generated/endpoints/specs/specs", () => ({
  useSpecsGetSpec: () => ({ isPending: false, isError: false, data: spec }),
  useSpecsCompareVersions: () => ({ isPending: false, isError: false, data: comparison }),
}));

describe("CompareView", () => {
  it("summarises and shows each change, only the changed rows first", async () => {
    render(<CompareView />);
    const summary = screen.getByRole("list", { name: "Summary of the changes" });
    expect(within(summary).getByText("1 row added")).toBeInTheDocument();
    expect(within(summary).getByText("1 column renamed or retyped")).toBeInTheDocument();
    expect(screen.getByText("PopPK dataset")).toBeInTheDocument();

    const table = screen.getByRole("table");
    // The renamed column shows its old name, the changed cell both values
    expect(within(table).getByRole("columnheader", { name: /Label\s*Description/ })).toBeInTheDocument();
    expect(within(table).getByText("Dose")).toHaveClass("whitespace-pre-wrap");
    expect(within(table).getByText("Dose amount")).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: /removed/ })).toBeInTheDocument();
    // Unchanged rows only on request
    expect(within(table).queryByText("ID")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show every row" }));
    expect(within(screen.getByRole("table")).getByText("ID")).toBeInTheDocument();
  });
});
