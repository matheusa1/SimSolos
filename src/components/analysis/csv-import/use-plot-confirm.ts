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
  /** Told the positions before and after, so a signed-in user's sampling is rewritten (CA02). */
  onConfirmed?: (before: SamplesState, after: SamplesState) => void;
};

/** Applies the confirmed positions; the model decides whether the form source and the interpretation follow. */
export function usePlotConfirm({ state, setState, averageMode, values, updateSource, interpret, onConfirmed }: Deps) {
  return (draft: PlotDraft) => {
    if (!state) return;
    const next = confirmPlotDraft(state, draft);
    const effects = plotConfirmEffects(state, next, averageMode);
    setState(next);
    if (effects.source) updateSource(effects.source);
    if (effects.reinterpret) interpret(values);
    onConfirmed?.(state, next);
  };
}
