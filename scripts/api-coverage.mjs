// Regenerates API_COVERAGE.md: which backend endpoints the frontend uses.
//
//   pnpm api:coverage
//
// Reads the backend's OpenAPI description (same source as `pnpm gen:api`: the
// running backend, or OPENAPI_URL), then searches our own code (src/, except the
// generated folder, ignoring comments) for each endpoint's generated function,
// hook or Zod schema. Run it after adding a page, regenerating the API, or adding
// backend endpoints.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SOURCE_DIR = join(ROOT, "src");
const GENERATED_DIR = join(SOURCE_DIR, "api", "generated");
const OUTPUT = "API_COVERAGE.md";
const INPUT = process.env.OPENAPI_URL ?? "http://localhost:8000/openapi.json";

// Endpoints the UI should never call, with the reason (shown in the report)
const NOT_FOR_THE_UI = {
  "health-ready": "Server readiness check for the hosting platform",
  "workspaces-list_my_workspaces": "Hidden until organizations exist; projects belong to your personal workspace",
};

// Endpoints our code calls directly instead of through generated functions
const DIRECT_USES = {
  "auth-refresh": "lib/api/fetcher.ts (automatic, when a request gets 401)",
};

// --- Load the OpenAPI description -------------------------------------------------

async function loadSpec() {
  try {
    if (/^https?:\/\//.test(INPUT)) {
      const response = await fetch(INPUT);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    }
    return JSON.parse(readFileSync(INPUT, "utf8"));
  } catch (error) {
    console.error(
      `Couldn't read the API description from ${INPUT} (${error.message}).\n` +
        "Start the backend (uv run poe dev) or set OPENAPI_URL to a URL or an openapi.json file.",
    );
    process.exit(1);
  }
}

// --- Read our code -----------------------------------------------------------------

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

// Comments mention names without using them, so drop them before searching.
// The [^:] keeps "http://" inside strings intact.
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;
const LINE_COMMENT = /(^|[^:])\/\/.*$/gm;
const stripComments = (text) => text.replace(BLOCK_COMMENT, "").replace(LINE_COMMENT, "$1");

const allFiles = listFiles(SOURCE_DIR);
const isGenerated = (file) => file.startsWith(GENERATED_DIR + sep);
const ourFiles = allFiles
  .filter((file) => !isGenerated(file))
  .map((file) => ({
    path: relative(SOURCE_DIR, file).split(sep).join("/"),
    text: stripComments(readFileSync(file, "utf8")),
  }));
const generatedText = allFiles
  .filter(isGenerated)
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");

// --- Match endpoints to code ---------------------------------------------------------

// orval camel-cases the operation ID: "auth-verify_email" → authVerifyEmail
function camel(operationId) {
  return operationId
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part, index) => (index === 0 ? part[0].toLowerCase() : part[0].toUpperCase()) + part.slice(1))
    .join("");
}
const pascal = (name) => name[0].toUpperCase() + name.slice(1);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function usagesOf(operationId) {
  const base = camel(operationId);
  const Base = pascal(base);
  const names = [
    base,
    `use${Base}`,
    `get${Base}Url`,
    `get${Base}QueryKey`,
    `get${Base}QueryOptions`,
    `get${Base}MutationOptions`,
    `${Base}Body`, // generated Zod schema
  ];
  const pattern = new RegExp(`\\b(${names.map(escapeRegExp).join("|")})\\b`);
  const files = ourFiles.filter(({ text }) => pattern.test(text)).map((file) => file.path);
  if (DIRECT_USES[operationId]) files.push(DIRECT_USES[operationId]);
  return files;
}

// First sentence of the endpoint's docstring, or its summary
function describe(operation) {
  const text = (operation.description ?? "").replace(/\s+/g, " ").trim();
  const firstSentence = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  return (firstSentence || operation.summary || "").replaceAll("|", "\\|");
}

// --- Build the report ----------------------------------------------------------------

const spec = await loadSpec();
const rows = [];
for (const [path, operations] of Object.entries(spec.paths ?? {})) {
  for (const [method, operation] of Object.entries(operations)) {
    const operationId = operation.operationId ?? `${method} ${path}`;
    const generated = new RegExp(`\\b${camel(operationId)}\\b`).test(generatedText);
    const usedIn = usagesOf(operationId);
    let status = usedIn.length > 0 ? "done" : "todo";
    if (NOT_FOR_THE_UI[operationId]) status = "backend-only";
    else if (!generated) status = "not-generated";
    rows.push({
      tag: operation.tags?.[0] ?? "other",
      endpoint: `${method.toUpperCase()} ${path}`,
      operationId,
      description: describe(operation),
      status,
      usedIn,
    });
  }
}

const STATUS_LABEL = {
  done: "✅ Used",
  todo: "❌ Not yet",
  "backend-only": "➖ Not for the UI",
  "not-generated": "⚠️ Not generated (run `pnpm gen:api`)",
};

const count = (status) => rows.filter((row) => row.status === status).length;
const forUi = rows.filter((row) => row.status !== "backend-only").length;
const today = new Date().toISOString().slice(0, 10);
const backendOnly = count("backend-only");

const lines = [
  "# API coverage",
  "",
  `Which ${spec.info?.title ?? "backend"} endpoints the frontend uses. Generated on ${today} by \`pnpm api:coverage\`; don't edit by hand.`,
  "",
  `**${count("done")} of ${forUi}** endpoints meant for the UI are used` +
    (count("not-generated") ? `, ${count("not-generated")} aren't generated yet` : "") +
    `. ${backendOnly} ${backendOnly === 1 ? "is" : "are"} backend-only. Paths under "Used in" are relative to \`src/\`.`,
  "",
  "For each endpoint's inputs and outputs, see the backend's interactive docs (`/docs`).",
  "",
];

for (const tag of new Set(rows.map((row) => row.tag))) {
  lines.push(`## ${tag}`, "", "| Endpoint | What it does | Status | Used in |", "| --- | --- | --- | --- |");
  for (const row of rows.filter((r) => r.tag === tag)) {
    const usedIn =
      row.status === "backend-only"
        ? NOT_FOR_THE_UI[row.operationId]
        : row.usedIn.map((file) => `\`${file}\``).join("<br>") || "—";
    lines.push(`| \`${row.endpoint}\` | ${row.description} | ${STATUS_LABEL[row.status]} | ${usedIn} |`);
  }
  lines.push("");
}

writeFileSync(OUTPUT, lines.join("\n"), "utf8");
console.log(`Wrote ${OUTPUT}: ${count("done")}/${forUi} endpoints used, ${count("todo")} not yet.`);
