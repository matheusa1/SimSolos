import { decodeCsvBytes } from "./csv-decode";
import { detectDelimiter, type CsvDelimiter } from "./csv-delimiter";
import { buildCsvTable, type CsvTable } from "./csv-table";

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_DATA_ROWS = 2000;

export type CsvReadError = "not-csv" | "empty" | "no-data-rows" | "too-large" | "too-many-rows";

export type CsvReadResult =
  | { ok: true; text: string; delimiter: CsvDelimiter; table: CsvTable }
  | { ok: false; error: CsvReadError };

const fail = (error: CsvReadError): CsvReadResult => ({ ok: false, error });

const isCsvName = (fileName: string): boolean => fileName.toLowerCase().endsWith(".csv");

/** Reads a CSV file: validates it, decodes it, detects the delimiter and builds the table. */
export function readCsvFile(input: { fileName: string; bytes: Uint8Array }): CsvReadResult {
  const { fileName, bytes } = input;
  if (bytes.length > MAX_FILE_BYTES) return fail("too-large");
  if (!isCsvName(fileName) || bytes.includes(0)) return fail("not-csv");
  const text = decodeCsvBytes(bytes);
  if (text.trim() === "") return fail("empty");
  const delimiter = detectDelimiter(text);
  const table = buildCsvTable(text, delimiter);
  if (table.rows.length === 0) return fail("no-data-rows");
  if (table.rows.length > MAX_DATA_ROWS) return fail("too-many-rows");
  return { ok: true, text, delimiter, table };
}
