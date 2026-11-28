import { describe, expect, it } from "vitest";

import { colorValue, nextSelection, reservedColorReason, rowTint, shared, STATUSES } from "./marks";

describe("row colours", () => {
  it("tints a row with its exact colour, presets and custom colours alike", () => {
    const sky = rowTint("sky");
    const custom = rowTint("#7c3aed");
    expect(sky.style).toEqual({ "--row-tint": "var(--mark-sky-picked)" });
    expect(custom.style).toEqual({ "--row-tint": "#7c3aed" });
    // One class for every colour: mixed with white, dark text (the same in both themes)
    expect(sky.className).toBe(custom.className);
    expect(sky.className).toContain("var(--mark-paper)");
    expect(sky.className).toContain("text-(--mark-ink)");
    expect(rowTint(null)).toEqual({});
  });

  it("refuses custom colours that look like a status", () => {
    expect(reservedColorReason("#7c3aed")).toBeNull(); // violet
    expect(reservedColorReason("#0ea5e9")).toBeNull(); // sky blue
    expect(reservedColorReason("#22c55e")).toMatch(/Done/); // green
    expect(reservedColorReason("#ef4444")).toMatch(/Blocked/); // red
    expect(reservedColorReason("#f59e0b")).toMatch(/In progress/); // amber
    expect(reservedColorReason("#9ca3af")).toMatch(/To do/); // grey
    expect(reservedColorReason("blue")).toBe("Pick a colour.");
  });
});

describe("status colours", () => {
  it("give the dot, the row edge and the progress bar the badge's text colour", () => {
    for (const status of ["in_progress", "done", "blocked"] as const) {
      const { badge, edge, bar } = STATUSES[status];
      const colour = badge
        .split(" ")
        .find((name) => name.startsWith("text-"))
        ?.replace(/^text-/, "");
      expect(bar).toBe(`bg-${colour}`);
      expect(edge).toBe(`border-l-${colour}`);
    }
  });
});

describe("colorValue", () => {
  it("is the exact colour picked: a preset's token or the custom colour itself", () => {
    expect(colorValue("red")).toBe("var(--mark-red)");
    expect(colorValue("#3e5fa0")).toBe("#3e5fa0");
  });
});

describe("shared", () => {
  it("gives the value every item shares, or null", () => {
    expect(shared(["done", "done"])).toBe("done");
    expect(shared(["done", "todo"])).toBeNull();
    expect(shared([])).toBeNull();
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
