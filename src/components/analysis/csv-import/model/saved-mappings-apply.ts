import { columnIndexOf } from "./mapping-columns";
import { MAPPING_ELEMENTS } from "./mapping-types";
import type { ColumnMapping } from "./mapping-types";
import type { SavedMapping } from "./saved-mappings";

export type AppliedMapping = { mapping: ColumnMapping; missingHeaders: string[] };

/** Matches saved columns to the current CSV by header name; absent ones become "do not inform". */
export function applySavedMapping(saved: SavedMapping, headers: string[]): AppliedMapping {
  const columns: ColumnMapping["columns"] = {};
  const missingHeaders: string[] = [];
  for (const element of MAPPING_ELEMENTS) {
    const choice = saved.mapping.columns[element];
    if (!choice) continue;
    if (columnIndexOf(headers, choice.header) >= 0) columns[element] = choice;
    else if (!missingHeaders.includes(choice.header)) missingHeaders.push(choice.header);
  }
  return { mapping: { delimiter: saved.mapping.delimiter, columns }, missingHeaders };
}
