import type { CsvDelimiter } from "./csv-delimiter";

type ScanState = { rows: string[][]; row: string[]; field: string; inQuotes: boolean };

function endField(state: ScanState): void {
  state.row.push(state.field);
  state.field = "";
}

function endRow(state: ScanState): void {
  endField(state);
  state.rows.push(state.row);
  state.row = [];
}

/** Handles one char inside a quoted field; returns the next index. */
function stepQuoted(state: ScanState, text: string, index: number): number {
  const char = text.charAt(index);
  if (char !== '"') {
    state.field += char;
    return index + 1;
  }
  if (text.charAt(index + 1) === '"') {
    state.field += '"';
    return index + 2;
  }
  state.inQuotes = false;
  return index + 1;
}

/** Handles one char outside quotes; returns the next index. */
function stepPlain(state: ScanState, text: string, index: number, delimiter: string): number {
  const char = text.charAt(index);
  if (char === '"' && state.field === "") state.inQuotes = true;
  else if (char === delimiter) endField(state);
  else if (char === "\n" || char === "\r") {
    endRow(state);
    return char === "\r" && text.charAt(index + 1) === "\n" ? index + 2 : index + 1;
  } else state.field += char;
  return index + 1;
}

const isBlankRow = (row: string[]): boolean => row.every((cell) => cell === "");

/** Parses CSV text into trimmed rows, skipping rows whose cells are all blank. */
export function parseCsv(text: string, delimiter: CsvDelimiter): string[][] {
  const state: ScanState = { rows: [], row: [], field: "", inQuotes: false };
  let index = 0;
  while (index < text.length) {
    index = state.inQuotes
      ? stepQuoted(state, text, index)
      : stepPlain(state, text, index, delimiter);
  }
  if (state.field !== "" || state.row.length > 0) endRow(state);
  return state.rows.map((row) => row.map((cell) => cell.trim())).filter((row) => !isBlankRow(row));
}
