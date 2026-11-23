import type { AnalysisFormValues } from "../../analysis-form-model";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { Sample } from "./sample-types";
import { averageSamples } from "./samples-average";
import { persistEdits } from "./samples-average-mode";
import { canSelectNext, canSelectPrevious, sampleCounts, selectedIndex, selectedSample, type SamplesState } from "./samples-state";

const texts = ptBR.csvImport.samples;

export type SampleOption = { value: string; label: string };

export type AverageInfo = { active: boolean; available: boolean; used: number; ignored: number; total: number };

export type SamplesPanelModel = {
  options: SampleOption[];
  selectedId: string;
  pending: number;
  canPrevious: boolean;
  canNext: boolean;
  announcement: string;
  average: AverageInfo;
};

function optionOf(sample: Sample): SampleOption {
  if (sample.status === "ok") return { value: sample.id, label: sample.name };
  return { value: sample.id, label: `${sample.name} (${texts.status[sample.status]})` };
}

function positionOf(state: SamplesState, pending: number): string {
  const position = fillTemplate(texts.position, { current: selectedIndex(state) + 1, total: state.samples.length });
  const base = `${position}: ${selectedSample(state).name}`;
  if (pending === 0) return base;
  return `${base} — ${fillTemplate(ptBR.csvImport.finish.pending, { pending })}`;
}

function averageInfoOf(state: SamplesState, target: string, active: boolean): AverageInfo {
  const { available, used, ignored, total } = averageSamples(state.samples, target);
  return { active, available, used, ignored, total };
}

function announcementOf(state: SamplesState, pending: number, average: AverageInfo): string {
  if (average.active) return fillTemplate(texts.average.activated, { used: average.used, total: average.total });
  return positionOf(state, pending);
}

/**
 * Everything the samples panel shows. With the average off, the selected sample is taken with the form's
 * current values (on a copy, nothing is saved), so its status, the pending count and the average
 * counts follow the user's corrections live. With the average on the form is not a sample, so it is ignored.
 */
export function samplesPanelModel(state: SamplesState, formValues: AnalysisFormValues, averageMode: boolean): SamplesPanelModel {
  const live = persistEdits(state, formValues, averageMode);
  const { pending } = sampleCounts(live);
  const average = averageInfoOf(live, formValues.targetBaseSaturation, averageMode);
  return {
    options: live.samples.map(optionOf),
    selectedId: live.selectedId,
    pending,
    canPrevious: !averageMode && canSelectPrevious(live),
    canNext: !averageMode && canSelectNext(live),
    announcement: announcementOf(live, pending, average),
    average,
  };
}
