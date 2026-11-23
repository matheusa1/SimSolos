import { buildCsvTable } from "./csv-table";
import type { CsvDelimiter } from "./csv-delimiter";
import type { CsvReadResult } from "./csv-read";
import { applySavedMapping } from "./saved-mappings-apply";
import type { SavedMapping } from "./saved-mappings";
import { setColumn, setUnit } from "./mapping-columns";
import { suggestMapping } from "./mapping-suggest";
import type { MappingElement, MappingUnit } from "./mapping-types";
import type { WizardState } from "./wizard-state-types";

export { initialWizardState } from "./wizard-state-types";
export type { WizardState, WizardStep, WizardFile } from "./wizard-state-types";

export function loadFile(state: WizardState, name: string, result: CsvReadResult): WizardState {
  if (!result.ok) return { ...state, file: null, fileError: result.error, mapping: null, missingHeaders: [] };
  const { text, delimiter, table } = result;
  const mapping = suggestMapping(table.headers, delimiter);
  return { ...state, file: { name, text, delimiter, table }, fileError: null, mapping, missingHeaders: [] };
}

/** Rebuilds the table with the new delimiter; manual adjustments are discarded. */
export function changeDelimiter(state: WizardState, delimiter: CsvDelimiter): WizardState {
  if (!state.file) return state;
  const table = buildCsvTable(state.file.text, delimiter);
  const mapping = suggestMapping(table.headers, delimiter);
  return { ...state, file: { ...state.file, delimiter, table }, mapping, missingHeaders: [] };
}

export function setElementColumn(state: WizardState, element: MappingElement, header: string | null): WizardState {
  if (!state.mapping) return state;
  return { ...state, mapping: setColumn(state.mapping, element, header) };
}

export function setElementUnit(state: WizardState, element: MappingElement, unit: MappingUnit): WizardState {
  if (!state.mapping) return state;
  return { ...state, mapping: setUnit(state.mapping, element, unit) };
}

export function applySaved(state: WizardState, saved: SavedMapping): WizardState {
  if (!state.file) return state;
  const { mapping, missingHeaders } = applySavedMapping(saved, state.file.table.headers);
  return { ...state, mapping, missingHeaders };
}
