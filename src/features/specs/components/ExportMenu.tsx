"use client";

import { ChevronDown, Download, FileDown, FileSpreadsheet, FileText, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { getExportsExportVersionUrl } from "@/api/generated/endpoints/exports/exports";
import type { ExportFormat } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiDownload } from "@/lib/api/fetcher";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

const EXPORT_FORMATS: { format: ExportFormat; label: string; hint: string; icon: LucideIcon }[] = [
  { format: "xlsx", label: "Excel", hint: "The table to work from", icon: FileSpreadsheet },
  { format: "docx", label: "Word", hint: "The document to read and edit", icon: FileText },
  { format: "pdf", label: "PDF", hint: "To read, print or file as it is", icon: FileDown },
];

type ExportTarget = { specId: string; version: { number: number; label: string } };

/** Downloads a version as a file (built by the API, which records the export). */
function useExportVersion({ specId, version }: ExportTarget) {
  const [pending, setPending] = useState(false);
  const exportAs = async (format: ExportFormat) => {
    setPending(true);
    try {
      await apiDownload(getExportsExportVersionUrl(specId, version.number, { format }), `${version.label}.${format}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setPending(false);
    }
  };
  return { exportAs, pending };
}

/** "Export as Excel / Word" items, for a menu (e.g. a versions table row's ⋯ menu). */
export function ExportMenuItems(props: ExportTarget) {
  const { exportAs, pending } = useExportVersion(props);
  return (
    <>
      <DropdownMenuLabel className="text-xs text-muted-foreground">Export</DropdownMenuLabel>
      {EXPORT_FORMATS.map(({ format, label, hint, icon: Icon }) => (
        <DropdownMenuItem key={format} disabled={pending} onSelect={() => void exportAs(format)}>
          <Icon aria-hidden />
          <span className="grid">
            <span>{label}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </span>
        </DropdownMenuItem>
      ))}
    </>
  );
}

/**
 * The version page's Export button, with the formats in a menu. `primary` makes it the page's
 * main button (when there's no review action to take instead).
 */
export function ExportButton({ primary, ...props }: ExportTarget & { primary?: boolean }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant={primary ? "default" : "outline"}>
          <Download aria-hidden />
          Export
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <ExportMenuItems {...props} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
