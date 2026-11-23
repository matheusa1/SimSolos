export type CsvDelimiter = "," | ";";

const SAMPLE_LINES = 10;

function countOutsideQuotes(line: string, delimiter: CsvDelimiter): number {
  let inQuotes = false;
  let count = 0;
  for (const char of line) {
    if (char === '"') inQuotes = !inQuotes;
    else if (char === delimiter && !inQuotes) count += 1;
  }
  return count;
}

function sampleLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .slice(0, SAMPLE_LINES);
}

/** Per-line count when every sampled line has the same count (> 0); otherwise 0. */
function consistentCount(lines: string[], delimiter: CsvDelimiter): number {
  const counts = lines.map((line) => countOutsideQuotes(line, delimiter));
  const first = counts[0] ?? 0;
  return counts.every((count) => count === first) ? first : 0;
}

function totalCount(lines: string[], delimiter: CsvDelimiter): number {
  return lines.reduce((sum, line) => sum + countOutsideQuotes(line, delimiter), 0);
}

/** Picks "," or ";" by consistency across the first lines; ties go to ";". */
export function detectDelimiter(text: string): CsvDelimiter {
  const lines = sampleLines(text);
  const semicolon = consistentCount(lines, ";");
  const comma = consistentCount(lines, ",");
  if (semicolon > 0 || comma > 0) return comma > semicolon ? "," : ";";
  return totalCount(lines, ",") > totalCount(lines, ";") ? "," : ";";
}
