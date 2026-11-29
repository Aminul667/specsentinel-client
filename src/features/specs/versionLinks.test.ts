import { describe, expect, it } from "vitest";

import type { SpecRead, SpecVersionSummary } from "@/api/generated/models";
import { newVersionOptions } from "./components/NewVersionDialog";
import {
  comparePath,
  latestPath,
  newVersionBlockedReason,
  nextVersionNumber,
  openPath,
  setupStep,
  specTableRows,
} from "./versionLinks";

const version = (number: number, extra: Partial<SpecVersionSummary> = {}): SpecVersionSummary => ({
  number,
  label: `spec-1001-v${number}`,
  status: "approved",
  datasetName: "pk",
  datasetFormat: null,
  sourceCount: 1,
  columnCount: 2,
  rowCount: 3,
  createdBy: null,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: `2026-11-0${number}T00:00:00Z`,
  ...extra,
});

const spec = (extra: Partial<SpecRead> = {}): SpecRead =>
  ({
    id: "s1",
    identifier: "spec-1001",
    versionLabel: "spec-1001-v2",
    startVersion: 1,
    currentVersion: 2,
    currentStatus: "approved",
    permissions: ["view", "edit", "delete"],
    updatedAt: "2026-11-09T00:00:00Z",
    versions: [version(2), version(1)],
    newVersionBlocked: null,
    ...extra,
  }) as SpecRead;

const notCreated = spec({ versionLabel: "spec-1001-v3", startVersion: 3, currentVersion: null, versions: [] });

describe("specTableRows", () => {
  it("gives every version its own row, and a specification without one a setup row", () => {
    const rows = specTableRows([spec(), { ...notCreated, id: "s2" }]);
    expect(rows.map((row) => [row.key, row.label, row.status])).toEqual([
      ["s1:2", "spec-1001-v2", "approved"],
      ["s1:1", "spec-1001-v1", "approved"],
      ["s2:new", "spec-1001-v3", null],
    ]);
    expect(rows[2].version).toBeNull();
  });
});

describe("where links go", () => {
  it("opens a set-up version's page", () => {
    expect(openPath(spec(), version(2))).toBe("/specs/s1/versions/2");
  });

  it("opens the setup step still to do, for editors of a draft", () => {
    const draft = version(2, { status: "draft", columnCount: 0 });
    expect(setupStep(draft)).toBe("table");
    expect(setupStep({ ...draft, sourceCount: 0 })).toBe("sources");
    expect(openPath(spec(), draft)).toBe("/specs/s1/versions/2/edit?step=table");
    // Someone who can't edit sees the page instead
    expect(openPath(spec({ permissions: ["view"] }), draft)).toBe("/specs/s1/versions/2");
  });

  it("opens the first version's setup until it's created, and the latest version after", () => {
    expect(latestPath(notCreated)).toBe("/specs/s1/versions/new");
    expect(latestPath(spec())).toBe("/specs/s1/versions/2");
  });

  it("compares with the version before", () => {
    expect(comparePath("s1", 4)).toBe("/specs/s1/versions/4/compare?base=3");
  });
});

describe("new versions", () => {
  it("count up from the first number", () => {
    expect(nextVersionNumber(notCreated)).toBe(3);
    expect(nextVersionNumber(spec())).toBe(3);
  });

  it("say why one can't start", () => {
    expect(newVersionBlockedReason(spec())).toBeNull();
    expect(newVersionBlockedReason(spec({ permissions: ["view"] }))).toMatch(/edit access/);
    expect(newVersionBlockedReason(notCreated)).toBe("spec-1001-v3 isn't created yet: finish its setup first.");
    expect(newVersionBlockedReason(spec({ newVersionBlocked: "spec-1001-v2 is in review." }))).toBe(
      "spec-1001-v2 is in review.",
    );
  });

  it("offer each specification, greyed out with the reason", () => {
    expect(newVersionOptions([spec(), { ...notCreated, id: "s2" }])).toEqual([
      { value: "s1", label: "spec-1001-v3", description: "A copy of spec-1001-v2", disabledReason: undefined },
      {
        value: "s2",
        label: "spec-1001-v3",
        description: undefined,
        disabledReason: "spec-1001-v3 isn't created yet: finish its setup first.",
      },
    ]);
  });
});
