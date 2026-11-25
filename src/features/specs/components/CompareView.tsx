"use client";

import { ArrowLeft, ArrowRight, ChevronDown, GitCompareArrows } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSpecsCompareVersions, useSpecsGetSpec } from "@/api/generated/endpoints/specs/specs";
import type {
  ColumnChange,
  FieldChange,
  RowChange,
  SourceChange,
  SpecRead,
  VersionComparison,
} from "@/api/generated/models";
import { AppBreadcrumbs } from "@/components/shared/AppBreadcrumbs";
import { CollapsibleCard } from "@/components/shared/CollapsibleCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { specCrumbs } from "../crumbs";
import { RichTextView } from "../richText";
import { DOCUMENT_CELL, DocumentValue } from "./SpecDocument";

// How a change looks: added in green, removed in red and struck through
const ADDED = "bg-success/40";
const REMOVED = "bg-status-changes text-muted-foreground line-through";
const BEFORE = "text-muted-foreground line-through";

const OUTPUT_FIELDS: Record<string, string> = {
  datasetName: "Dataset name",
  datasetLabel: "Label",
  datasetFormat: "Format",
  sortKeys: "Sort keys",
  textBefore: "Text before the table",
  textAfter: "Text after the table",
};

/**
 * /specs/[specId]/versions/[version]/compare?base=N: what changed in this version since
 * another one (by default the one before).
 */
export function CompareView() {
  const { specId, version } = useParams<{ specId: string; version: string }>();
  const number = Number(version);
  const base = Number(useSearchParams().get("base") ?? number - 1);
  const spec = useSpecsGetSpec(specId);
  const comparison = useSpecsCompareVersions(specId, number, { base }, { query: { enabled: base >= 1 } });

  if (spec.isPending || (base >= 1 && comparison.isPending)) return <PageSkeleton label="Comparing the versions" />;
  if (spec.isError || comparison.isError || base < 1) {
    return (
      <LoadError
        error={spec.error ?? comparison.error ?? new Error("There's no earlier version to compare with.")}
        thing="comparison"
        backHref={`/specs/${specId}/versions/${number}`}
        backLabel="Back to the version"
        onRetry={() => void comparison.refetch()}
      />
    );
  }
  if (!comparison.data) return <PageSkeleton label="Comparing the versions" />;
  return <Comparison spec={spec.data} comparison={comparison.data} />;
}

function Comparison({ spec, comparison }: { spec: SpecRead; comparison: VersionComparison }) {
  const [onlyChanges, setOnlyChanges] = useState(true);
  const { summary } = comparison;
  const changedRows = summary.rowsAdded + summary.rowsRemoved + summary.rowsChanged + summary.rowsMoved;
  const changedColumns = summary.columnsAdded + summary.columnsRemoved + summary.columnsChanged;
  const nothing = changedRows + changedColumns + summary.otherChanges === 0;
  const versionHref = `/specs/${spec.id}/versions/${comparison.number}`;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <AppBreadcrumbs
        items={specCrumbs(
          spec,
          { label: `v${comparison.number}`, href: versionHref },
          { label: `Compared with v${comparison.baseNumber}` },
        )}
      />
      <PageHeader
        eyebrow={<span className="text-sm text-muted-foreground">Compare versions</span>}
        title={
          <span className="font-mono">
            {comparison.baseLabel} <ArrowRight className="inline size-5 align-middle" aria-label="to" />{" "}
            {comparison.label}
          </span>
        }
        description="What changed from the first version to the second."
        actions={
          <>
            <BasePicker spec={spec} comparison={comparison} />
            <Button variant="outline" asChild>
              <Link href={versionHref}>
                <ArrowLeft aria-hidden />
                Back to v{comparison.number}
              </Link>
            </Button>
          </>
        }
      />

      {nothing ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No changes"
          text={`${comparison.label} is the same as ${comparison.baseLabel}.`}
        />
      ) : (
        <>
          <Summary comparison={comparison} />
          {(comparison.output.length > 0 || comparison.sources.length > 0) && (
            <CollapsibleCard title="Output and sources" defaultOpen>
              <dl className="grid gap-3">
                {comparison.output.map((change) => (
                  <FieldRow key={change.field} change={change} />
                ))}
                {comparison.sources.map((change) => (
                  <SourceRow key={change.name} change={change} />
                ))}
              </dl>
            </CollapsibleCard>
          )}
          {changedRows + changedColumns > 0 && (
            <CollapsibleCard
              title="Specification table"
              defaultOpen
              actions={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={!onlyChanges}
                  onClick={() => setOnlyChanges(!onlyChanges)}
                >
                  {onlyChanges ? "Show every row" : "Only changed rows"}
                </Button>
              }
            >
              <ChangesTable comparison={comparison} onlyChanges={onlyChanges} />
            </CollapsibleCard>
          )}
          {comparison.texts.length > 0 && (
            <CollapsibleCard title="Text before and after the table" defaultOpen>
              <div className="grid gap-6">
                {comparison.texts.map((change) => (
                  <div key={change.field} className="grid gap-2">
                    <p className="text-sm font-medium">{OUTPUT_FIELDS[change.field] ?? change.field}</p>
                    <div className="grid gap-2 md:grid-cols-2">
                      <TextVersion label={`v${comparison.baseNumber}`} value={change.before} className={BEFORE} />
                      <TextVersion label={`v${comparison.number}`} value={change.after} />
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleCard>
          )}
          <Legend />
        </>
      )}
    </div>
  );
}

/** Choose which version this one is compared with. */
function BasePicker({ spec, comparison }: { spec: SpecRead; comparison: VersionComparison }) {
  const router = useRouter();
  const others = spec.versions.filter((v) => v.number !== comparison.number && v.rowCount > 0);
  if (others.length < 2) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          Compare with v{comparison.baseNumber}
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {others.map((other) => (
          <DropdownMenuItem
            key={other.number}
            onSelect={() => router.push(`/specs/${spec.id}/versions/${comparison.number}/compare?base=${other.number}`)}
          >
            <span className="font-mono">{other.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Summary({ comparison }: { comparison: VersionComparison }) {
  const s = comparison.summary;
  const items = [
    [s.rowsAdded, "row added", "rows added", ADDED],
    [s.rowsRemoved, "row removed", "rows removed", "bg-status-changes text-status-changes-foreground"],
    [s.rowsChanged, "row changed", "rows changed", "bg-status-review text-status-review-foreground"],
    [s.rowsMoved, "row moved", "rows moved", "bg-info text-info-foreground"],
    [s.columnsAdded, "column added", "columns added", ADDED],
    [s.columnsRemoved, "column removed", "columns removed", "bg-status-changes text-status-changes-foreground"],
    [
      s.columnsChanged,
      "column renamed or retyped",
      "columns renamed or retyped",
      "bg-status-review text-status-review-foreground",
    ],
    [s.otherChanges, "other change", "other changes", "bg-muted text-foreground"],
  ] as const;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Summary of the changes">
      {items
        .filter(([count]) => count > 0)
        .map(([count, one, many, tone]) => (
          <li key={one}>
            <Badge variant="secondary" className={cn("tabular-nums", tone)}>
              {count} {count === 1 ? one : many}
            </Badge>
          </li>
        ))}
    </ul>
  );
}

function FieldRow({ change }: { change: FieldChange }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-muted-foreground">{OUTPUT_FIELDS[change.field] ?? change.field}</dt>
      <dd className="flex flex-wrap items-baseline gap-2 text-sm">
        {change.before ? <span className={BEFORE}>{change.before}</span> : <Empty />}
        <ArrowRight className="size-3.5 self-center text-muted-foreground" aria-label="now" />
        {change.after ? <span className="font-medium">{change.after}</span> : <Empty />}
      </dd>
    </div>
  );
}

function SourceRow({ change }: { change: SourceChange }) {
  const describe = (source: SourceChange["before"]) =>
    source ? [source.name, source.model, source.description].filter(Boolean).join(" · ") : "";
  const what = { added: "Source added", removed: "Source removed", changed: "Source changed", unchanged: "" }[
    change.kind
  ];
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-muted-foreground">{what}</dt>
      <dd className="flex flex-wrap items-baseline gap-2 text-sm">
        {change.before && <span className={BEFORE}>{describe(change.before)}</span>}
        {change.before && change.after && (
          <ArrowRight className="size-3.5 self-center text-muted-foreground" aria-label="now" />
        )}
        {change.after && <span className="font-medium">{describe(change.after)}</span>}
      </dd>
    </div>
  );
}

/** No value (not crossed out even where an old value would be). */
const Empty = ({ children = "empty" }: { children?: string }) => (
  <span className="text-xs text-muted-foreground italic no-underline">{children}</span>
);

function TextVersion({ label, value, className }: { label: string; value: string | null; className?: string }) {
  return (
    <div className="grid content-start gap-1 rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {value ? <RichTextView value={value} className={className} /> : <Empty />}
    </div>
  );
}

/** Every column of both versions; rows coloured by what happened to them. */
function ChangesTable({ comparison, onlyChanges }: { comparison: VersionComparison; onlyChanges: boolean }) {
  const rows = onlyChanges ? comparison.rows.filter((row) => row.kind !== "unchanged" || row.moved) : comparison.rows;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-sm">
        <caption className="sr-only">
          Rows and cells changed from v{comparison.baseNumber} to v{comparison.number}
        </caption>
        <thead>
          <tr>
            <th scope="col" className={cn(DOCUMENT_CELL, "w-16 bg-muted text-left text-muted-foreground")}>
              #
            </th>
            {comparison.columns.map((change) => (
              <ColumnHead key={change.column.id} change={change} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={comparison.columns.length + 1} className={cn(DOCUMENT_CELL, "text-muted-foreground")}>
                No rows changed: only columns did.
              </td>
            </tr>
          ) : (
            rows.map((row) => <ChangeRow key={row.id} row={row} columns={comparison.columns} />)
          )}
        </tbody>
      </table>
    </div>
  );
}

function ColumnHead({ change }: { change: ColumnChange }) {
  return (
    <th
      scope="col"
      className={cn(
        DOCUMENT_CELL,
        "bg-muted text-left font-semibold",
        change.kind === "added" && ADDED,
        change.kind === "removed" && REMOVED,
      )}
    >
      {change.beforeName && <span className={cn(BEFORE, "mr-1.5 font-normal")}>{change.beforeName}</span>}
      {change.column.name}
      {change.kind === "added" && <span className="ml-1.5 text-xs font-normal">(new)</span>}
      {change.kind === "removed" && <span className="sr-only"> (removed)</span>}
    </th>
  );
}

const ROW_LABELS = { added: "added", removed: "removed", changed: "changed", unchanged: "" } as const;

function ChangeRow({ row, columns }: { row: RowChange; columns: ColumnChange[] }) {
  const changed = new Map((row.changes ?? []).map((change) => [change.columnId, change]));
  return (
    <tr className={cn(row.kind === "added" && ADDED, row.kind === "removed" && REMOVED)}>
      <th scope="row" className={cn(DOCUMENT_CELL, "text-left font-normal text-muted-foreground tabular-nums")}>
        <span className="grid">
          <span>{row.numberAfter ?? row.numberBefore}</span>
          {row.moved && <span className="text-xs no-underline">was #{row.numberBefore}</span>}
          {row.kind !== "unchanged" && <span className="sr-only">{ROW_LABELS[row.kind]}</span>}
        </span>
      </th>
      {columns.map(({ column, kind }) => {
        const change = changed.get(column.id);
        return (
          <td
            key={column.id}
            className={cn(DOCUMENT_CELL, change && "bg-status-review/60", kind === "removed" && "bg-muted/40")}
          >
            {change ? (
              <span className="grid gap-1">
                {change.before ? (
                  <span className={BEFORE}>
                    <DocumentValue column={column} value={change.before} />
                  </span>
                ) : (
                  <Empty>was empty</Empty>
                )}
                {change.after ? <DocumentValue column={column} value={change.after} /> : <Empty>now empty</Empty>}
              </span>
            ) : (
              <DocumentValue column={column} value={row.values[column.id] ?? ""} />
            )}
          </td>
        );
      })}
    </tr>
  );
}

function Legend() {
  const items = [
    [ADDED, "Added"],
    ["bg-status-changes", "Removed"],
    ["bg-status-review/60", "Changed (old value crossed out, then the new one)"],
  ] as const;
  return (
    <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Colours">
      {items.map(([tone, label]) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className={cn("size-3 rounded-sm border", tone)} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
