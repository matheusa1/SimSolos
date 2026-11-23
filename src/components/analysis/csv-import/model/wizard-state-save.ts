import type { ColumnMapping } from "./mapping-types";
import { sameName, type SavedMapping } from "./saved-mappings";
import type { WizardState } from "./wizard-state-types";

export function validateMappingName(name: string, saved: readonly SavedMapping[]): "ok" | "empty" | "exists" {
  if (name.trim() === "") return "empty";
  return saved.some((entry) => sameName(entry.name, name)) ? "exists" : "ok";
}

/** The current mapping carrying the delimiter currently in use. */
export function mappingToSave(state: WizardState): ColumnMapping | null {
  if (!state.mapping) return null;
  return { ...state.mapping, delimiter: state.file?.delimiter ?? state.mapping.delimiter };
}
