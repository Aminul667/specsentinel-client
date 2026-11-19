"use client";

import type { SpecColumn, SpecRow } from "@/api/generated/models";
import { cn } from "@/lib/utils";
import { ColumnHeader, RowNumberHeader, tableLayout, ZoomableTableFrame } from "./specTableLayout";

// Placeholder bar widths, so empty rows look like data (fixed: no randomness while rendering)
const BAR_WIDTHS = ["w-14", "w-20", "w-10"];

type SpecTablePreviewProps = {
  columns: SpecColumn[];
  /** The variables; without any, a few placeholder rows show the table's shape. */
  rows?: SpecRow[];
  zoomable?: boolean;
  className?: string;
};

/** The specification table, read-only: "#", the columns in order, and the rows' values. */
export function SpecTablePreview({ columns, rows = [], zoomable = false, className }: SpecTablePreviewProps) {
  const { lockedCount, rowNumberStyle, cellStyle, cellClass, rowNumberClass } = tableLayout(columns);
  const placeholder = rows.length === 0;
  const numberCell = cn("z-10 bg-card px-3 py-2.5 text-muted-foreground tabular-nums", rowNumberClass);

  return (
    <ZoomableTableFrame zoomable={zoomable} className={className}>
      {(tableProps) => (
        <table {...tableProps} className="w-full min-w-max border-collapse text-sm">
          <caption className="sr-only">
            Specification table: {columns.length} columns, {rows.length} rows
            {lockedCount > 0 ? `, the first ${lockedCount} columns locked` : ""}
          </caption>
          <thead>
            <tr className="border-b">
              <RowNumberHeader style={rowNumberStyle} className={rowNumberClass} />
              {columns.map((column, index) => (
                <th
                  key={column.id}
                  scope="col"
                  style={cellStyle(index)}
                  className={cn("relative bg-muted px-3 py-2.5 text-left align-top", cellClass(index))}
                >
                  <ColumnHeader column={column} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {placeholder
              ? [0, 1, 2].map((row) => (
                  <tr key={row} className="border-b last:border-b-0">
                    <td style={rowNumberStyle} className={numberCell}>
                      {row + 1}
                    </td>
                    {columns.map((column, index) => (
                      <td
                        key={column.id}
                        style={cellStyle(index)}
                        className={cn("bg-card px-3 py-3", cellClass(index))}
                        aria-hidden
                      >
                        <span
                          className={cn("block h-2 rounded-full bg-muted", BAR_WIDTHS[(row + index) % BAR_WIDTHS.length])}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row, rowIndex) => (
                  <tr key={row.id} className="border-b last:border-b-0">
                    <td style={rowNumberStyle} className={numberCell}>
                      {rowIndex + 1}
                    </td>
                    {columns.map((column, index) => {
                      const value = row.values[column.id] ?? "";
                      return (
                        <td
                          key={column.id}
                          style={cellStyle(index)}
                          className={cn("bg-card px-3 py-2.5 align-top", cellClass(index))}
                          title={value.includes("\n") || value.length > 40 ? value : undefined}
                        >
                          <span className="block truncate">{value.split("\n")[0]}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
          </tbody>
        </table>
      )}
    </ZoomableTableFrame>
  );
}
