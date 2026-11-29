import type { SpecRead, SpecVersionStatus, SpecVersionSummary } from "@/api/generated/models";

/** Versions whose content can still change (mirrors EDITABLE_STATUSES in the API). */
export const EDITABLE_STATUSES: ReadonlySet<SpecVersionStatus> = new Set(["draft", "changes_requested"]);

export const versionPath = (specId: string, number: number) => `/specs/${specId}/versions/${number}`;
/** Setup step 1 of a specification's first version. */
export const createPath = (specId: string) => `/specs/${specId}/versions/new`;
/** What changed in a version since the one before it. */
export const comparePath = (specId: string, number: number) =>
  `${versionPath(specId, number)}/compare?base=${number - 1}`;

type SetupCounts = Pick<SpecVersionSummary, "sourceCount" | "columnCount" | "rowCount">;

/** The first setup step a version still needs (sources, then the table), or null when it's set up. */
export function setupStep(version: SetupCounts): "sources" | "table" | null {
  if (version.sourceCount === 0) return "sources";
  if (version.columnCount === 0 || version.rowCount === 0) return "table";
  return null;
}

/**
 * Where opening a version goes: its setup while that isn't finished (for people who can edit it),
 * otherwise its page. A specification without a version opens its first version's setup.
 */
export function openPath(spec: Pick<SpecRead, "id" | "permissions">, version: SpecVersionSummary | null): string {
  if (!version) return createPath(spec.id);
  const step = setupStep(version);
  const canSetUp = spec.permissions.includes("edit") && EDITABLE_STATUSES.has(version.status);
  return step && canSetUp
    ? `${versionPath(spec.id, version.number)}/edit?step=${step}`
    : versionPath(spec.id, version.number);
}

/** Where a specification's own link goes: its latest version (or that version's setup). */
export function latestPath(spec: SpecRead): string {
  const latest = spec.versions.find((version) => version.number === spec.currentVersion) ?? null;
  return openPath(spec, latest);
}

/** One row of the study page's table: a version, or a specification whose first version isn't created. */
export type SpecTableRow = {
  key: string;
  spec: SpecRead;
  version: SpecVersionSummary | null;
  label: string;
  status: SpecVersionStatus | null;
  updatedAt: string;
};

/** Every version of every specification as its own row (spec-1001-v1, spec-1001-v2…). */
export function specTableRows(specs: readonly SpecRead[]): SpecTableRow[] {
  return specs.flatMap((spec): SpecTableRow[] =>
    spec.versions.length === 0
      ? [
          {
            key: `${spec.id}:new`,
            spec,
            version: null,
            label: spec.versionLabel,
            status: null,
            updatedAt: spec.updatedAt,
          },
        ]
      : spec.versions.map((version) => ({
          key: `${spec.id}:${version.number}`,
          spec,
          version,
          label: version.label,
          status: version.status,
          updatedAt: version.updatedAt,
        })),
  );
}

/** The number the next version of a specification gets. */
export const nextVersionNumber = (spec: Pick<SpecRead, "currentVersion" | "startVersion">) =>
  spec.currentVersion === null ? spec.startVersion : spec.currentVersion + 1;

/** Why a specification can't get a new version now, or null if it can. */
export function newVersionBlockedReason(spec: SpecRead): string | null {
  if (!spec.permissions.includes("edit")) return "You need edit access to add versions to it.";
  if (spec.currentVersion === null) return `${spec.versionLabel} isn't created yet: finish its setup first.`;
  return spec.newVersionBlocked;
}
