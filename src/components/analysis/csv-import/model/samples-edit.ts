import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { MAX_SAMPLES } from "@/server/sampling/types";
import { initialAnalysisValues, type AnalysisFormValues } from "@/components/analysis/analysis-form-model";
import { statusOf } from "./build-samples-status";
import type { Sample } from "./sample-types";
import { persistEdits } from "./samples-average-mode";
import { updateSelectedValues, type SamplesState } from "./samples-state";

/** First "Amostra N" not in use, starting at the position the new sample takes. */
function defaultName(samples: readonly Sample[]): string {
  const taken = new Set(samples.map((sample) => sample.name));
  const nameAt = (n: number) => fillTemplate(ptBR.csvImport.samples.defaultName, { n });
  let position = samples.length + 1;
  while (taken.has(nameAt(position))) position += 1;
  return nameAt(position);
}

/** Random ids are never reused, so removing samples cannot make two of them collide. */
function emptySample(samples: readonly Sample[], targetBaseSaturation: string): Sample {
  const values = { ...initialAnalysisValues(), targetBaseSaturation };
  return {
    id: `manual-${crypto.randomUUID()}`,
    origin: "manual",
    name: defaultName(samples),
    values,
    calculated: [],
    status: statusOf(values, false),
    location: null,
  };
}

/** A sampling whose only sample holds what is already typed on the form. */
function startSampling(values: AnalysisFormValues): SamplesState {
  const first = emptySample([], values.targetBaseSaturation);
  return updateSelectedValues({ samples: [first], selectedId: first.id }, values);
}

/** Without a sampling there is always room for one. */
export const canAddSample = (state: SamplesState | null): boolean => (state?.samples.length ?? 0) < MAX_SAMPLES;

/**
 * Appends an empty sample and selects it, keeping the form edits (CA04). Without a sampling,
 * the form data becomes the first sample (CA02). A full sampling only keeps the edits.
 */
export function addSample(state: SamplesState | null, values: AnalysisFormValues, averageMode: boolean): SamplesState {
  const current = state ? persistEdits(state, values, averageMode) : startSampling(values);
  if (!canAddSample(current)) return current;
  const added = emptySample(current.samples, values.targetBaseSaturation);
  return { samples: [...current.samples, added], selectedId: added.id };
}

/** The name is trimmed; a blank one is refused and the previous name stays. */
export function renameSample(state: SamplesState, id: string, name: string): SamplesState {
  const trimmed = name.trim();
  if (trimmed === "") return state;
  const samples = state.samples.map((sample) => (sample.id === id ? { ...sample, name: trimmed } : sample));
  return { ...state, samples };
}

/** A sampling always keeps at least one sample. */
export const canDeleteSample = (state: SamplesState): boolean => state.samples.length > 1;

/** The sample that takes the place of a removed one: the next, or the previous after the last. */
function neighbourId(samples: readonly Sample[], removed: number): string {
  return (samples[removed] ?? samples[removed - 1])!.id;
}

/** Removes a sample, keeping the form edits (CA04); removing the selected one selects a neighbour. */
export function deleteSample(state: SamplesState, id: string, values: AnalysisFormValues, averageMode: boolean): SamplesState {
  const current = persistEdits(state, values, averageMode);
  const index = current.samples.findIndex((sample) => sample.id === id);
  if (index < 0 || !canDeleteSample(current)) return current;
  const samples = current.samples.filter((sample) => sample.id !== id);
  return { samples, selectedId: id === current.selectedId ? neighbourId(samples, index) : current.selectedId };
}
