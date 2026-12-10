import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { MAX_SAMPLES } from "@/server/sampling/types";
import { initialAnalysisValues, type AnalysisFormValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";
import { addSample, canAddSample, canDeleteSample, deleteSample, renameSample } from "./samples-edit";
import { editedState } from "./sampling-sync-snapshot";
import { selectedSample, type SamplesState } from "./samples-state";

/** The sampling plus what the form holds, which may not be written into the selected sample yet. */
export type SamplesScreen = {
  state: SamplesState | null;
  values: AnalysisFormValues;
  averageMode: boolean;
  /** The form was cleared and shows no sample. */
  formDetached: boolean;
};

const showsNoSample = ({ averageMode, formDetached }: SamplesScreen) => averageMode || formDetached;

/** Why no sample can be added; null while there is room. */
export function addBlockedReason(state: SamplesState | null): string | null {
  return canAddSample(state) ? null : fillTemplate(ptBR.csvImport.samples.addLimit, { max: MAX_SAMPLES });
}

/** `born`: there was no sampling, so this one still has to be saved (CA02, CA03); null when it is full. */
export function addedSample(screen: SamplesScreen): { state: SamplesState; born: boolean } | null {
  if (!canAddSample(screen.state)) return null;
  return { state: addSample(screen.state, screen.values, showsNoSample(screen)), born: screen.state === null };
}

/** `load`: the form must show the selected sample again (CA06); null when nothing can be removed. */
export function removedSample(screen: SamplesScreen, id: string): { state: SamplesState; load: boolean } | null {
  const { state, values, averageMode } = screen;
  if (!state || !canDeleteSample(state) || !state.samples.some((sample) => sample.id === id)) return null;
  const next = deleteSample(state, id, values, showsNoSample(screen));
  return { state: next, load: averageMode || next.selectedId !== state.selectedId };
}

/** The sample on the form as the next interpretation must identify it, form edits included. */
function formSample(state: SamplesState, screen: SamplesScreen): Sample {
  return selectedSample(editedState(state, screen.values, false));
}

/** `source`: set when the renamed sample is the one on the form (CA05); null when the name is refused. */
export function renamedSample(screen: SamplesScreen, id: string, name: string): { state: SamplesState; source: Sample | null } | null {
  if (!screen.state) return null;
  const state = renameSample(screen.state, id, name);
  if (state === screen.state) return null;
  const onForm = id === state.selectedId && !showsNoSample(screen);
  return { state, source: onForm ? formSample(state, screen) : null };
}

/**
 * Only a positioned sample can change its source by being edited: incomplete, a manual one loses
 * the point; completed again, it gets it back (CA12). Null when there is nothing to update.
 */
export function liveSourceSample(screen: SamplesScreen): Sample | null {
  const { state } = screen;
  if (!state || showsNoSample(screen) || !selectedSample(state).location) return null;
  return formSample(state, screen);
}

/** The report of a new start: empty, with the screen's V% target (CA10). */
export function emptyFormValues(targetBaseSaturation: string): AnalysisFormValues {
  return { ...initialAnalysisValues(), targetBaseSaturation };
}

/** What replacing the current sampling means: a saved one stays in the history. */
export function replaceDescription(currentStaysSaved: boolean): string {
  const texts = ptBR.csvImport.samples.replaceConfirm;
  return currentStaysSaved ? texts.savedDescription : texts.description;
}

/** Announced when another sampling is started: "still saved" only when that is true. */
export function newSamplingMessage(previousStaysSaved: boolean): string {
  const texts = ptBR.csvImport.samples;
  return previousStaysSaved ? texts.newSamplingStartedSaved : texts.newSamplingStarted;
}
