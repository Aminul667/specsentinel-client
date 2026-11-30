import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// The theme as written: the root block, the dark block and the theme entries of globals.css
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8").replace(/\r\n/g, "\n");
const block = (selector: string) => {
  const start = css.indexOf(`\n${selector} {`);
  return css.slice(start, css.indexOf("\n}", start));
};

/** Every `btn-<action>` class the app's components use. */
function usedActions(): string[] {
  const names = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.tsx")) {
        for (const match of readFileSync(path, "utf8").matchAll(/["\s]btn-([a-z-]+)["\s]/g)) names.add(match[1]);
      }
    }
  };
  walk(join(process.cwd(), "src"));
  return [...names];
}

describe("action buttons", () => {
  it("pick their colour with btn-<action>, applied by the Button's tint variant", () => {
    // Only the colour: a style here would compete with the Button's own classes
    expect(css).toMatch(/@utility btn-\* \{\n {2}--btn-tint: --value\(--color-action-\*\);\n\}/);
    const button = readFileSync(join(process.cwd(), "src/components/ui/button.tsx"), "utf8");
    expect(button).toContain(
      'tint: "border-(--btn-tint)/30 bg-(--btn-tint)/10 text-(--btn-tint) hover:bg-(--btn-tint)/20"',
    );
  });

  it("each have their colour as a token, in both themes", () => {
    const names = usedActions();
    // A sample, so a broken search fails rather than checking nothing
    expect(names).toEqual(expect.arrayContaining(["edit", "share", "approve", "request-changes", "comments"]));
    for (const name of names) {
      expect(block(":root"), name).toMatch(new RegExp(`--action-${name}: [^;]+;`));
      expect(block(".dark"), name).toMatch(new RegExp(`--action-${name}: [^;]+;`));
      expect(css, name).toContain(`--color-action-${name}: var(--action-${name});`);
    }
  });
});
