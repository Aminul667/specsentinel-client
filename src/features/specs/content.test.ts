import { describe, expect, it } from "vitest";

import { sourcesSchema, sourceSuggestions } from "./content";

const values = (suggestions: { value: string }[]) => suggestions.map((option) => option.value);

describe("source dataset suggestions", () => {
  it("leave out datasets another row already has, whatever their case", () => {
    const second = values(sourceSuggestions(["DM", "", " ex "], 1));
    expect(second).not.toContain("DM");
    expect(second).not.toContain("EX");
    expect(second).toContain("PC");
  });

  it("keep a row's own dataset, so it still shows as picked", () => {
    expect(values(sourceSuggestions(["DM", "EX"], 0))).toContain("DM");
  });

  it("are backed by the form refusing a dataset typed twice", () => {
    const parsed = sourcesSchema.safeParse({ sources: [{ name: "DM" }, { name: "dm" }] });
    expect(parsed.error?.issues[0]).toMatchObject({
      path: ["sources", 1, "name"],
      message: "This source is already listed.",
    });
  });
});
