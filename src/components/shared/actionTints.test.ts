import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ACTION_TINTS } from "./actionTints";

// The theme as written: the root block, the dark block and the theme entries of globals.css
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8").replace(/\r\n/g, "\n");
const block = (selector: string) => {
  const start = css.indexOf(`\n${selector} {`);
  return css.slice(start, css.indexOf("\n}", start));
};

describe("quick-link colours", () => {
  it("come from global tokens, in both themes", () => {
    for (const name of Object.keys(ACTION_TINTS)) {
      expect(block(":root")).toMatch(new RegExp(`--action-${name}: [^;]+;`));
      expect(block(".dark")).toMatch(new RegExp(`--action-${name}: [^;]+;`));
      expect(css).toContain(`--color-action-${name}: var(--action-${name});`);
    }
  });

  it("tint each button in its own colour: background, border and text", () => {
    for (const [name, classes] of Object.entries(ACTION_TINTS)) {
      expect(classes).toContain(`bg-action-${name}/10`);
      expect(classes).toContain(`border-action-${name}/30`);
      expect(classes).toContain(`text-action-${name}`);
    }
  });
});
