import type { SavedAnalysisInput, SavedCorrectionConfig } from "@/server/history/types";
import { ANALYSIS_FIELDS, initialAnalysisValues, stringifyNumber, type AnalysisFormValues } from "../analysis-form-model";
import { initialConfigValues, type CorrectionConfigValues } from "../correction-config-model";

function fieldText(value: number | string | undefined): string {
  if (value === undefined) return "";
  return typeof value === "number" ? stringifyNumber(value) : value;
}

/** The saved report as form values; an absent optional value stays empty, never zero (CA14). */
export function savedFormValues(input: SavedAnalysisInput): AnalysisFormValues {
  const filled = Object.fromEntries(ANALYSIS_FIELDS.map((name) => [name, fieldText(input[name])]));
  return { ...initialAnalysisValues(), ...filled };
}

/** The saved correction settings have the shape of the defaults, so they are filled the same way. */
export function savedConfigValues(config: SavedCorrectionConfig): CorrectionConfigValues {
  return initialConfigValues(config);
}
