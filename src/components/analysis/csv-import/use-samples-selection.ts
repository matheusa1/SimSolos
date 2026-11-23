"use client";

import type { AnalysisFormValues } from "../analysis-form-model";
import { selectNext, selectPrevious, selectSample, updateSelectedValues, type SamplesState } from "./model/samples-state";

type SelectionDeps = {
  state: SamplesState | null;
  setState: (state: SamplesState) => void;
  values: AnalysisFormValues;
  load: (state: SamplesState) => void;
};

/** Moves between samples, saving the form edits into the current one first so they survive the trip. */
export function useSamplesSelection({ state, setState, values, load }: SelectionDeps) {
  const moveSelection = (move: (current: SamplesState) => SamplesState) => {
    if (!state) return;
    const next = move(updateSelectedValues(state, values));
    setState(next);
    if (next.selectedId !== state.selectedId) load(next);
  };

  return {
    select: (id: string) => moveSelection((current) => selectSample(current, id)),
    selectNext: () => moveSelection(selectNext),
    selectPrevious: () => moveSelection(selectPrevious),
  };
}
