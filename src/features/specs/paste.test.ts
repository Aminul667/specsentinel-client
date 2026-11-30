import { describe, expect, it } from "vitest";

import type { SpecColumn, SpecRow } from "@/api/generated/models";
import { parseClipboardTable, planPaste } from "./paste";

const column = (id: string, type: SpecColumn["type"] = "text"): SpecColumn => ({
  id,
  name: id,
  type,
  options: [],
  valuesFrom: "own",
  valuesColumn: null,
  locked: false,
  width: null,
});

describe("parseClipboardTable", () => {
  it("splits cells on tabs and rows on line breaks, ignoring the final line break", () => {
    expect(parseClipboardTable("ID\tSubject\r\nTIME\tTime\r\n")).toEqual([
      ["ID", "Subject"],
      ["TIME", "Time"],
    ]);
  });

  it("keeps tabs, line breaks and quotes inside a quoted cell", () => {
    expect(parseClipboardTable('DV\t"Line one\nLine two"\nAMT\t"say ""dose""\tnow"')).toEqual([
      ["DV", "Line one\nLine two"],
      ["AMT", 'say "dose"\tnow'],
    ]);
  });

  it("keeps empty cells", () => {
    expect(parseClipboardTable("a\t\tc")).toEqual([["a", "", "c"]]);
  });

  it("returns nothing for empty text", () => {
    expect(parseClipboardTable("")).toEqual([]);
  });
});

describe("planPaste", () => {
  const columns = [column("var"), column("label"), column("derivation", "rich_text")];
  const rows: SpecRow[] = [
    { id: "r1", values: {} },
    { id: "r2", values: {} },
  ];

  it("fills existing rows and adds the rest as new rows", () => {
    const plan = planPaste(
      [
        ["ID", "Subject"],
        ["TIME", "Time"],
        ["DV", "Concentration"],
      ],
      columns,
      rows,
      { row: 1, col: 0 },
    );
    expect(plan.request.updates).toEqual([{ rowId: "r2", values: { var: "ID", label: "Subject" } }]);
    expect(plan.request.newRows).toEqual([
      { var: "TIME", label: "Time" },
      { var: "DV", label: "Concentration" },
    ]);
    expect(plan.cellCount).toBe(6);
    expect(plan.skippedColumns).toBe(0);
  });

  it("leaves out columns beyond the last one, and turns text into rich text where needed", () => {
    const plan = planPaste([["x", "Line 1\nLine 2", "extra"]], columns, rows, { row: 0, col: 1 });
    expect(plan.skippedColumns).toBe(1);
    const values = plan.request.updates?.[0]?.values ?? {};
    expect(values.label).toBe("x");
    expect(JSON.parse(values.derivation ?? "")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Line 1" }] },
        { type: "paragraph", content: [{ type: "text", text: "Line 2" }] },
      ],
    });
  });
});
