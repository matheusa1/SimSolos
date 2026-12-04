"use client";

import type { AnalysisFormValues } from "../analysis-form-model";
import type { LinkedProperty } from "./model/property-link";
import { composeAnnouncement } from "./model/samples-announcement";
import { activeCalculated } from "./model/samples-load";
import { samplesPanelModel } from "./model/samples-panel-model";
import { selectedSample, type SamplesState } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { usePlotConfirm } from "./use-plot-confirm";
import { useSamplesAverage } from "./use-samples-average";
import { useSamplesImport } from "./use-samples-import";
import { useSamplesSelection } from "./use-samples-selection";
import { useSyncedSampling } from "./use-synced-sampling";

/** What the panel shows: its model, the announcement and the calculated fields still untouched on the form. */
function panelParts(state: SamplesState | null, notice: string, values: AnalysisFormValues, averageMode: boolean) {
  const model = state ? samplesPanelModel(state, values, averageMode) : null;
  const calculatedFields = state && !averageMode ? activeCalculated(selectedSample(state), values) : [];
  return { model, announcement: composeAnnouncement(notice, model?.announcement ?? null), calculatedFields };
}

/** Composes the sampling state, the import flow, the selection and the average, plus what the panel shows. */
export function useSamplesView(deps: SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void }) {
  const { state, notice, importButtonRef, apply, discard, linkedProperty, changeLink, afterPlacement, ...rest } = useSyncedSampling(deps);
  const imports = useSamplesImport({ hasSamples: state !== null, apply, importButtonRef });
  const selection = useSamplesSelection({ state, values: deps.values, ...rest });
  const average = useSamplesAverage({ ...deps, state, ...rest });
  const onConfirmed = (prev: SamplesState, next: SamplesState) =>
    afterPlacement({ prev, next, prevLinked: linkedProperty, nextLinked: linkedProperty });
  const confirmPlot = usePlotConfirm({ ...deps, state, setState: rest.setState, averageMode: rest.averageMode, onConfirmed });
  const panel = panelParts(state, notice, deps.values, rest.averageMode);
  const { restore, syncNotice, retrySync, openSamplingId, accountReady } = rest;
  const reopening = { restore, openSamplingId, accountReady };
  return { ...panel, ...imports, ...selection, ...average, discard, state, confirmPlot, linkedProperty, changeLink, syncNotice, retrySync, reopening };
}

export type SamplesView = ReturnType<typeof useSamplesView>;
