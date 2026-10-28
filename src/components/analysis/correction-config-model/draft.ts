import { phosphorusTargetFromTexture, type AnalysisFormValues } from "../analysis-form-model";
import type { CorrectionConfigValues } from "./param-specs";

/** Modal edits: the V% target and the correction settings, discarded on cancel. */
export type ConfigDraft = { targetBaseSaturation: string; config: CorrectionConfigValues };

export function createDraft(values: AnalysisFormValues, config: CorrectionConfigValues): ConfigDraft {
  const phosphorusTarget = phosphorusTargetFromTexture(values);
  const draftConfig =
    config.phosphorus.targetMgDm3 === "" && phosphorusTarget !== null
      ? { ...config, phosphorus: { ...config.phosphorus, targetMgDm3: phosphorusTarget } }
      : config;
  return { targetBaseSaturation: values.targetBaseSaturation, config: draftConfig };
}

export function applyDraft(
  values: AnalysisFormValues,
  draft: ConfigDraft,
): { values: AnalysisFormValues; config: CorrectionConfigValues } {
  return { values: { ...values, targetBaseSaturation: draft.targetBaseSaturation }, config: draft.config };
}
