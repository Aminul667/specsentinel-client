import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PRESET_COLORS } from "./marks";

// The theme as written: the root block and the dark block of globals.css
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8").replace(/\r\n/g, "\n");
const block = (selector: string) => {
  const start = css.indexOf(`\n${selector} {`);
  return css.slice(start, css.indexOf("\n}", start));
};

describe("picked colours in the theme", () => {
  it("define every preset once, in the root block", () => {
    for (const color of PRESET_COLORS) {
      expect(block(":root")).toMatch(new RegExp(`--mark-${color}: [^;]+;`));
      expect(css.match(new RegExp(`--mark-${color}:`, "g"))).toHaveLength(1);
    }
  });

  it("are not changed by the dark theme, nor are a coloured row's paper and ink", () => {
    expect(block(".dark")).not.toContain("--mark-");
  });
});
