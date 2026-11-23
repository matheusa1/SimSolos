import { parseCsvNumber } from "./csv-number";
import { columnIndexOf } from "./mapping-columns";
import { convertToFormUnit } from "./mapping-convert";
import { formatPrecise } from "./format-precise";
import type { MappingElement } from "./mapping-types";
import type { WizardState } from "./wizard-state-types";

const DEFAULT_LIMIT = 5;

export function filePreview(state: WizardState, limit = DEFAULT_LIMIT): { headers: string[]; rows: string[][] } {
  if (!state.file) return { headers: [], rows: [] };
  const { headers, rows } = state.file.table;
  return { headers, rows: rows.slice(0, limit) };
}

/** Raw cell and its value converted to the form unit (pt-BR text); null when not numeric. */
export function convertedPreview(
  state: WizardState,
  element: MappingElement,
  limit = DEFAULT_LIMIT,
): { raw: string; converted: string | null }[] {
  const choice = state.mapping?.columns[element];
  const table = state.file?.table;
  const index = choice && table ? columnIndexOf(table.headers, choice.header) : -1;
  if (!choice || !table || index < 0) return [];
  return table.rows.slice(0, limit).map((row) => {
    const raw = row[index] ?? "";
    const value = parseCsvNumber(raw);
    return { raw, converted: value === null ? null : formatPrecise(convertToFormUnit(element, choice.unit, value)) };
  });
}
