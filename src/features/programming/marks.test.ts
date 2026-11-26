import { describe, expect, it } from "vitest";

import { nextSelection, rowTint } from "./marks";

describe("row colours", () => {
  it("tints presets through their class and custom colours through a style", () => {
    expect(rowTint("sky")).toEqual({ className: "bg-mark-sky/20" });
    expect(rowTint("#7c3aed").style?.backgroundColor).toContain("#7c3aed");
    expect(rowTint(null)).toEqual({});
  });
});

describe("row selection", () => {
  const order = ["a", "b", "c", "d"];
  it("toggles one row, or selects a range with Shift", () => {
    expect([...nextSelection(new Set(), order, "b", null, false)]).toEqual(["b"]);
    expect([...nextSelection(new Set(["b"]), order, "b", "b", false)]).toEqual([]);
    expect([...nextSelection(new Set(["b"]), order, "d", "b", true)].sort()).toEqual(["b", "c", "d"]);
    expect([...nextSelection(new Set(["d"]), order, "a", "d", true)].sort()).toEqual(["a", "b", "c", "d"]);
  });
});
