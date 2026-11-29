import { describe, expect, it } from "vitest";

import type { SpecColumn } from "@/api/generated/models";
import { nextColumnName } from "../content";
import { clampColumnWidth, MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH, tableLayout } from "./specTableLayout";
import { dropSide } from "./tableDnd";

const column = (id: string, extra: Partial<SpecColumn> = {}): SpecColumn => ({
  id,
  name: id,
  type: "text",
  options: [],
  valuesFrom: "own",
  valuesColumn: null,
  locked: false,
  width: null,
  ...extra,
});

describe("nextColumnName", () => {
  it("numbers after the existing columns, skipping names in use", () => {
    expect(nextColumnName([])).toBe("Column 1");
    expect(nextColumnName([column("a", { name: "Column 2" })])).toBe("Column 3");
  });
});

describe("tableLayout", () => {
  it("stacks locked columns after # using their widths", () => {
    const { lockedCount, cellStyle } = tableLayout([
      column("a", { locked: true, width: 100 }),
      column("b", { locked: true }),
      column("c"),
    ]);
    expect(lockedCount).toBe(2);
    expect(cellStyle(0)).toMatchObject({ left: 60, width: 100 });
    // b has no width of its own: locked columns get a default so they can stack
    expect(cellStyle(1)).toMatchObject({ left: 160, width: 176 });
    // c is free and automatic
    expect(cellStyle(2)).toBeUndefined();
  });

  it("gives a free column its set width", () => {
    expect(tableLayout([column("a", { width: 240 })]).cellStyle(0)).toEqual({
      width: 240,
      minWidth: 240,
      maxWidth: 240,
    });
  });
});

describe("clampColumnWidth", () => {
  it("keeps widths within the limits and whole", () => {
    expect(clampColumnWidth(10)).toBe(MIN_COLUMN_WIDTH);
    expect(clampColumnWidth(99_999)).toBe(MAX_COLUMN_WIDTH);
    expect(clampColumnWidth(150.6)).toBe(151);
  });
});

describe("dropSide", () => {
  it("lands after when moving forward, before when moving back, nowhere on itself", () => {
    expect(dropSide(1, 3)).toBe("after");
    expect(dropSide(3, 1)).toBe("before");
    expect(dropSide(2, 2)).toBeNull();
  });
});
