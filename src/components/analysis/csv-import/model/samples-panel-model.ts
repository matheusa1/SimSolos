import type { AnalysisFormValues } from "../../analysis-form-model";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { Sample } from "./sample-types";
import { canSelectNext, canSelectPrevious, sampleCounts, selectedIndex, selectedSample, updateSelectedValues, type SamplesState } from "./samples-state";

const texts = ptBR.csvImport.samples;

export type SampleOption = { value: string; label: string };

export type SamplesPanelModel = {
  options: SampleOption[];
  selectedId: string;
  pending: number;
  canPrevious: boolean;
  canNext: boolean;
  announcement: string;
};

function optionOf(sample: Sample): SampleOption {
  if (sample.status === "ok") return { value: sample.id, label: sample.name };
  return { value: sample.id, label: `${sample.name} (${texts.status[sample.status]})` };
}

function announcementOf(state: SamplesState, pending: number): string {
  const position = fillTemplate(texts.position, { current: selectedIndex(state) + 1, total: state.samples.length });
  const base = `${position}: ${selectedSample(state).name}`;
  if (pending === 0) return base;
  return `${base} \u2014 ${fillTemplate(ptBR.csvImport.finish.pending, { pending })}`;
}

/**
 * Everything the samples panel shows. The selected sample is taken with the form's current values
 * (on a copy, nothing is saved), so its status and the pending count follow the user's corrections live.
 */
export function samplesPanelModel(state: SamplesState, formValues: AnalysisFormValues): SamplesPanelModel {
  const live = updateSelectedValues(state, formValues);
  const { pending } = sampleCounts(live);
  return {
    options: live.samples.map(optionOf),
    selectedId: live.selectedId,
    pending,
    canPrevious: canSelectPrevious(live),
    canNext: canSelectNext(live),
    announcement: announcementOf(live, pending),
  };
}
