import { CALCIUM_MAGNESIUM_FIELDS, missingRequired } from "./required-fields";
import type { MappingElement } from "./mapping-types";
import type { MissingInfo } from "./sample-types";
import type { WizardState } from "./wizard-state-types";

export type DerivedElement = "carbon" | "calcium" | "magnesium" | "calciumPlusMagnesium";

export function missingInfo(state: WizardState): MissingInfo[] {
  return state.mapping ? missingRequired(state.mapping) : [];
}

export function derivedElements(state: WizardState): DerivedElement[] {
  const columns = state.mapping?.columns;
  if (!columns) return [];
  const has = (element: MappingElement) => columns[element] !== undefined;
  const result: DerivedElement[] = [];
  if (!has("carbon") && has("organicMatter")) result.push("carbon");
  const mapped = CALCIUM_MAGNESIUM_FIELDS.filter(has);
  const third = CALCIUM_MAGNESIUM_FIELDS.find((element) => !has(element));
  if (mapped.length === 2 && third) result.push(third);
  return result;
}

export function importSummary(state: WizardState): { total: number; pending: number } {
  const pending = state.samples.filter((sample) => sample.status !== "ok").length;
  return { total: state.samples.length, pending };
}

export function canImport(state: WizardState): boolean {
  return state.step === "finish" && state.samples.length > 0;
}
