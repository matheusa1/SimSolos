"use client";

import type { LinkedProperty } from "./model/property-link";
import { composeAnnouncement } from "./model/samples-announcement";
import { activeCalculated } from "./model/samples-load";
import { samplesPanelModel } from "./model/samples-panel-model";
import { selectedSample } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useSamplesAverage } from "./use-samples-average";
import { useSamplesImport } from "./use-samples-import";
import { useSamplesSelection } from "./use-samples-selection";
import { useSamplingState } from "./use-sampling-state";

/** Composes the sampling state, the import flow, the selection and the average, plus what the panel shows. */
export function useSamplesView(deps: SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void }) {
  const { state, notice, importButtonRef, apply, discard, linkedProperty, changeLink, ...rest } = useSamplingState(deps);
  const imports = useSamplesImport({ hasSamples: state !== null, apply, importButtonRef });
  const selection = useSamplesSelection({ state, values: deps.values, ...rest });
  const average = useSamplesAverage({ ...deps, state, ...rest });
  const model = state ? samplesPanelModel(state, deps.values, rest.averageMode) : null;
  const editable = state && !rest.averageMode ? activeCalculated(selectedSample(state), deps.values) : [];

  return {
    model,
    announcement: composeAnnouncement(notice, model?.announcement ?? null),
    calculatedFields: editable,
    ...imports,
    ...selection,
    ...average,
    discard,
    linkedProperty,
    changeLink,
  };
}

export type SamplesView = ReturnType<typeof useSamplesView>;
