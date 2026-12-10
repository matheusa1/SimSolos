"use client";

import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AnalysisFormValues } from "../analysis-form-model";
import type { LinkedProperty } from "./model/property-link";
import { composeAnnouncement } from "./model/samples-announcement";
import { activeCalculated } from "./model/samples-load";
import { samplesPanelModel } from "./model/samples-panel-model";
import { selectedSample, type SamplesState } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useFormSourceSync } from "./use-form-source-sync";
import { usePlotConfirm } from "./use-plot-confirm";
import { useSamplesAverage } from "./use-samples-average";
import { useSamplesEdit } from "./use-samples-edit";
import { useSamplesImport } from "./use-samples-import";
import { useSamplesSelection } from "./use-samples-selection";
import { useSyncedSampling } from "./use-synced-sampling";

/** What the panel shows: its model, the announcement and the calculated fields still untouched on the form. */
function panelParts(state: SamplesState | null, notice: string, values: AnalysisFormValues, averageMode: boolean, detached: boolean) {
  const model = state ? samplesPanelModel(state, values, averageMode, detached) : null;
  const calculatedFields = state && !averageMode ? activeCalculated(selectedSample(state), values) : [];
  return { model, announcement: composeAnnouncement(notice, model?.announcement ?? null), calculatedFields };
}

type Deps = SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void };

type Synced = ReturnType<typeof useSyncedSampling>;

/** Adding, renaming and removing samples, the sampling's name and starting over (CA02–CA10). */
function useEditing(deps: Deps, synced: Synced, currentStaysSaved: () => boolean) {
  const { state, values, averageMode, formDetached } = { ...synced, values: deps.values };
  useFormSourceSync({ state, values, averageMode, formDetached }, deps.updateSource);
  const edit = useSamplesEdit({ ...deps, ...synced, currentStaysSaved });
  const renameSampling = (name: string) => {
    const renamed = synced.renameSampling(name);
    if (renamed) synced.setNotice(fillTemplate(ptBR.csvImport.samples.samplingRenamed, { name: name.trim() }));
    return renamed;
  };
  return { ...edit, samplingKey: synced.samplingKey, samplingName: synced.samplingName, renameSampling };
}

/** Composes the sampling state, the import flow, the selection and the average, plus what the panel shows. */
export function useSamplesView(deps: Deps) {
  const synced = useSyncedSampling(deps);
  const { state, notice, importButtonRef, apply, discard, linkedProperty, changeLink, ...rest } = synced;
  const currentStaysSaved = () => rest.openSamplingId() !== null && rest.syncNotice === null;
  const imports = useSamplesImport({ hasSamples: state !== null, apply, importButtonRef, currentStaysSaved });
  const selection = useSamplesSelection({ state, values: deps.values, ...rest });
  const average = useSamplesAverage({ ...deps, state, ...rest });
  const confirmPlot = usePlotConfirm({ ...deps, state, setState: rest.setState, averageMode: rest.averageMode || rest.formDetached });
  const panel = panelParts(state, notice, deps.values, rest.averageMode, rest.formDetached);
  const { restore, syncNotice, retrySync, openSamplingId, accountReady } = rest;
  const reopening = { restore, openSamplingId, accountReady };
  const editing = useEditing(deps, synced, currentStaysSaved);
  return { ...panel, ...imports, ...selection, ...average, ...editing, discard, state, confirmPlot, linkedProperty, changeLink, syncNotice, retrySync, reopening };
}

export type SamplesView = ReturnType<typeof useSamplesView>;
