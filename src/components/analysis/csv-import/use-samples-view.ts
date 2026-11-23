"use client";

import { activeCalculated } from "./model/samples-load";
import { samplesPanelModel } from "./model/samples-panel-model";
import { selectedSample } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useSamplesImport } from "./use-samples-import";
import { useSamplesSelection } from "./use-samples-selection";
import { useSamplingState } from "./use-sampling-state";

/** Composes the sampling state, the import flow and the selection, plus what the panel shows. */
export function useSamplesView(deps: SampleLoaderDeps) {
  const { state, notice, importButtonRef, apply, discard, ...rest } = useSamplingState(deps);
  const imports = useSamplesImport({ hasSamples: state !== null, apply, importButtonRef });
  const selection = useSamplesSelection({ state, values: deps.values, ...rest });
  const model = state ? samplesPanelModel(state, deps.values) : null;

  return {
    model,
    announcement: model?.announcement ?? notice,
    calculatedFields: state ? activeCalculated(selectedSample(state), deps.values) : [],
    ...imports,
    ...selection,
    discard,
  };
}

export type SamplesView = ReturnType<typeof useSamplesView>;
