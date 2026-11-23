import type { CsvDelimiter } from "./csv-delimiter";
import { parseCsv } from "./csv-parse";

export type CsvTable = { headers: string[]; rows: string[][] };

function fitToWidth(row: string[], width: number): string[] {
  return Array.from({ length: width }, (_, column) => row[column] ?? "");
}

/** First row is the header; data rows are padded or trimmed to the header width. */
export function buildCsvTable(text: string, delimiter: CsvDelimiter): CsvTable {
  const [headers = [], ...dataRows] = parseCsv(text, delimiter);
  return { headers, rows: dataRows.map((row) => fitToWidth(row, headers.length)) };
}
