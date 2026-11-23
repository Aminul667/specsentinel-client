import { describe, expect, it } from "vitest";

import type { SpecColumn, ThreadRead } from "@/api/generated/models";
import { countByTarget, filterThreads, targetKey, targetLabel } from "./threads";

const thread = (id: string, rowId: string, columnId: string | null, resolved = false): ThreadRead => ({
  id,
  rowId,
  columnId,
  createdAt: "2026-11-23T10:00:00Z",
  resolvedAt: resolved ? "2026-11-23T11:00:00Z" : null,
  resolvedBy: null,
  comments: [],
});

const version = {
  columns: [
    { id: "var", name: "Variable" },
    { id: "der", name: "Derivation" },
  ] as SpecColumn[],
  rows: [
    { id: "r1", values: { var: "ID" } as Record<string, string> },
    { id: "r2", values: { var: "EVID", der: "1 for doses" } },
  ],
};

describe("comment threads", () => {
  const threads = [thread("a", "r2", "der"), thread("b", "r2", "der", true), thread("c", "r2", null)];

  it("counts open and all threads per cell and row", () => {
    const counts = countByTarget(threads);
    expect(counts.get(targetKey({ rowId: "r2", columnId: "der" }))).toEqual({ open: 1, total: 2 });
    expect(counts.get(targetKey({ rowId: "r2", columnId: null }))).toEqual({ open: 1, total: 1 });
    expect(counts.get(targetKey({ rowId: "r1", columnId: null }))).toBeUndefined();
  });

  it("filters open and resolved threads", () => {
    expect(filterThreads(threads, "open").map((t) => t.id)).toEqual(["a", "c"]);
    expect(filterThreads(threads, "resolved").map((t) => t.id)).toEqual(["b"]);
    expect(filterThreads(threads, "all")).toHaveLength(3);
  });

  it("names a cell or row the way people recognise it", () => {
    expect(targetLabel(version, { rowId: "r2", columnId: "der" })).toBe("Row 2 (EVID) · Derivation");
    expect(targetLabel(version, { rowId: "r1", columnId: null })).toBe("Row 1 (ID)");
    expect(targetLabel(version, { rowId: "gone", columnId: null })).toBe("Deleted row");
  });
});
