import type { AnalysisFormValues } from "../analysis-form-model";
import type { CorrectionConfigValues } from "./param-specs";

/** Modal edits: the V% target and the correction settings, discarded on cancel. */
export type ConfigDraft = { targetBaseSaturation: string; config: CorrectionConfigValues };

export function createDraft(values: AnalysisFormValues, config: CorrectionConfigValues): ConfigDraft {
  return { targetBaseSaturation: values.targetBaseSaturation, config };
}

export function applyDraft(
  values: AnalysisFormValues,
  draft: ConfigDraft,
): { values: AnalysisFormValues; config: CorrectionConfigValues } {
  return { values: { ...values, targetBaseSaturation: draft.targetBaseSaturation }, config: draft.config };
}
