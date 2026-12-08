"use client";

import type { AnalysisFormValues } from "../analysis-form-model";
import type { FormSourceEvent } from "./model/sample-label";
import { confirmPlotDraft, type PlotDraft } from "./model/plot-draft";
import { plotConfirmEffects } from "./model/plot-positioning";
import type { SamplesState } from "./model/samples-state";

type Deps = {
  state: SamplesState | null;
  setState: (state: SamplesState) => void;
  averageMode: boolean;
  values: AnalysisFormValues;
  updateSource: (event: FormSourceEvent) => void;
  interpret: (values: AnalysisFormValues) => void;
};

/** Applies the confirmed positions; the model decides whether the form source and the interpretation follow. */
export function usePlotConfirm({ state, setState, averageMode, values, updateSource, interpret }: Deps) {
  return (draft: PlotDraft) => {
    if (!state) return;
    const next = confirmPlotDraft(state, draft);
    const effects = plotConfirmEffects(state, next, averageMode);
    setState(next);
    if (effects.source) updateSource(effects.source);
    if (effects.reinterpret) interpret(values);
  };
}
