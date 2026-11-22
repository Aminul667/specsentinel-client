import type { RowsUpdate, SpecColumn, SpecRow } from "@/api/generated/models";
import { parseRichText } from "./richText";

/**
 * Text copied from Excel, Google Sheets or similar, as rows of cells: tab between cells,
 * a line break between rows. A cell in double quotes can hold tabs, line breaks and ""
 * for a quote. The line break the copy usually ends with doesn't make an extra row.
 */
export function parseClipboardTable(text: string): string[][] {
  const input = text.replace(/\r\n?/g, "\n");
  const table: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === "\t") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      table.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    table.push(row);
  }
  return table;
}

/** A pasted text as a cell value for `column`: rich-text columns get it as paragraphs. */
function toCellValue(column: SpecColumn, text: string) {
  if (column.type === "rich_text") return text.trim() ? JSON.stringify(parseRichText(text)) : "";
  return text;
}

type PastePlan = {
  /** The request that saves the whole paste at once. */
  request: RowsUpdate;
  cellCount: number;
  /** Pasted columns that fell beyond the table's last column (not pasted). */
  skippedColumns: number;
};

/**
 * Where a pasted block goes, starting at the cell (row, col): over existing cells, and as
 * new rows at the end when it's longer than the table. Columns beyond the last are left out.
 */
export function planPaste(
  table: string[][],
  columns: SpecColumn[],
  rows: SpecRow[],
  start: { row: number; col: number },
): PastePlan {
  const request: RowsUpdate = { updates: [], newRows: [] };
  const width = Math.max(0, ...table.map((cells) => cells.length));
  const fits = Math.max(0, Math.min(width, columns.length - start.col));
  let cellCount = 0;

  table.forEach((cells, i) => {
    const values: Record<string, string> = {};
    for (let j = 0; j < fits; j += 1) {
      const column = columns[start.col + j];
      if (!column) continue;
      values[column.id] = toCellValue(column, cells[j] ?? "");
      cellCount += 1;
    }
    const existing = rows[start.row + i];
    if (existing) request.updates?.push({ rowId: existing.id, values });
    else request.newRows?.push(values);
  });

  return { request, cellCount, skippedColumns: width - fits };
}
