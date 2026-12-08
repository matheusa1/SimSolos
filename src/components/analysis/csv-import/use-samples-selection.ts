"use client";

import type { AnalysisFormValues } from "../analysis-form-model";
import { resolveSelection } from "./model/samples-average-mode";
import { selectNext, selectPrevious, selectSample, type SamplesState } from "./model/samples-state";

type SelectionDeps = {
  state: SamplesState | null;
  setState: (state: SamplesState) => void;
  values: AnalysisFormValues;
  load: (state: SamplesState) => void;
  averageMode: boolean;
  formDetached: boolean;
  setAverageMode: (on: boolean) => void;
  setNotice: (notice: string) => void;
};

/**
 * Moves between samples, saving the form edits into the current one first so they survive the trip.
 * Choosing a sample from the list while the average is on turns it off; Previous/Next do nothing then.
 */
export function useSamplesSelection({ state, setState, values, load, averageMode, formDetached, setAverageMode, setNotice }: SelectionDeps) {
  const moveSelection = (move: (current: SamplesState) => SamplesState) => {
    if (!state) return;
    const result = resolveSelection(state, values, averageMode || formDetached, move);
    setState(result.state);
    setAverageMode(false);
    setNotice("");
    if (result.load) load(result.state);
  };
  const step = (move: (current: SamplesState) => SamplesState) => {
    if (!averageMode) moveSelection(move);
  };

  return {
    select: (id: string) => moveSelection((current) => selectSample(current, id)),
    selectNext: () => step(selectNext),
    selectPrevious: () => step(selectPrevious),
  };
}
