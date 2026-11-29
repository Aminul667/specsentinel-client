import { describe, expect, it } from "vitest";

import type { SpecColumn } from "@/api/generated/models";
import { cellValues, listChoices, toggleValue } from "./lists";

const column = (extra: Partial<SpecColumn>): SpecColumn => ({
  id: "c",
  name: "C",
  type: "list",
  options: [],
  valuesFrom: "own",
  valuesColumn: null,
  locked: false,
  width: null,
  ...extra,
});

const content = {
  sources: [{ name: "DM" }, { name: "EX" }],
  rows: [
    { id: "r1", values: { v: "ID" } },
    { id: "r2", values: { v: " TIME " } },
    { id: "r3", values: {} },
    { id: "r4", values: { v: "ID" } },
  ],
} as Parameters<typeof listChoices>[1];

describe("listChoices", () => {
  it("offers a list's own values, one per cell", () => {
    expect(listChoices(column({ options: ["Draft", "Done"] }), content)).toEqual({
      values: ["Draft", "Done"],
      multiple: false,
    });
  });

  it("offers the source datasets, several per cell", () => {
    expect(listChoices(column({ valuesFrom: "sources" }), content)).toEqual({ values: ["DM", "EX"], multiple: true });
  });

  it("offers each value of the linked column once, in row order", () => {
    expect(listChoices(column({ valuesFrom: "column", valuesColumn: "v" }), content)).toEqual({
      values: ["ID", "TIME"],
      multiple: true,
    });
  });

  it("is null for other columns", () => {
    expect(listChoices(column({ type: "text" }), content)).toBeNull();
  });
});

describe("cell values", () => {
  const choices = { values: ["DM", "EX", "PC"], multiple: true };

  it("splits a cell with several values", () => {
    expect(cellValues("DM, EX ,", true)).toEqual(["DM", "EX"]);
    expect(cellValues("A, B", false)).toEqual(["A, B"]);
    expect(cellValues("", true)).toEqual([]);
  });

  it("ticks values in the list's order, keeping ones not in it last", () => {
    expect(toggleValue("PC", "DM", choices)).toBe("DM, PC");
    expect(toggleValue("DM, PC", "DM", choices)).toBe("PC");
    expect(toggleValue("OLD, PC", "EX", choices)).toBe("EX, PC, OLD");
  });
});
