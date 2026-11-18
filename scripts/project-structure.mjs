// Regenerates project-structure.ini: `pnpm structure`.
// Run it after adding, moving or removing files or folders.
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const OUTPUT = "project-structure.ini";
const EXCLUDED = new Set([".git", ".next", "node_modules", "out", "coverage", ".turbo", ".vercel", "tsconfig.tsbuildinfo"]);

const today = new Date().toISOString().slice(0, 10);

const header = `; ============================================================
; SpecSentinel — client project structure
; Web app for authoring NONMEM dataset specifications
; Generated: ${today} (regenerate with \`pnpm structure\`)
; Excluded: ${[...EXCLUDED].sort().join(", ")}
; ============================================================

[project]
name = specsentinel-client
role = Frontend (specsentinel.com); talks to specsentinel-server (api.specsentinel.com/v1)
stack = Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix, nova)
package_manager = pnpm

[tree]
; specsentinel-client/`;

const byName = (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });

function walk(dir, prefix) {
  const entries = readdirSync(dir, { withFileTypes: true }).filter((e) => !EXCLUDED.has(e.name));
  const dirs = entries.filter((e) => e.isDirectory()).sort(byName);
  const files = entries.filter((e) => !e.isDirectory()).sort(byName);
  const ordered = [...dirs, ...files];
  const lines = [];
  ordered.forEach((entry, index) => {
    const last = index === ordered.length - 1;
    const name = entry.isDirectory() ? `${entry.name}/` : entry.name;
    lines.push(`; ${prefix}${last ? "└── " : "├── "}${name}`);
    if (entry.isDirectory()) {
      lines.push(...walk(join(dir, entry.name), `${prefix}${last ? "    " : "│   "}`));
    }
  });
  return lines;
}

writeFileSync(OUTPUT, `${header}\n${walk(ROOT, "").join("\n")}\n`, "utf8");
console.log(`Wrote ${OUTPUT}`);
