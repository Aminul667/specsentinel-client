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
  it("keep each preset as picked in the root, the colour itself drawn from it", () => {
    for (const color of PRESET_COLORS) {
      expect(block(":root")).toMatch(new RegExp(`--mark-${color}-picked: [^;]+;`));
      expect(block(":root")).toContain(`--mark-${color}: var(--mark-${color}-picked);`);
    }
  });

  it("are never changed as picked by the dark theme, nor a coloured row's paper and ink", () => {
    const dark = block(".dark");
    expect(dark).not.toContain("-picked");
    expect(dark).not.toContain("--mark-paper");
    expect(dark).not.toContain("--mark-ink");
  });
});
