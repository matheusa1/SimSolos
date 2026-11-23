import { buildSamples } from "./build-samples";
import type { Sample } from "./sample-types";
import type { WizardState, WizardStep } from "./wizard-state-types";

function buildFrom(state: WizardState): Sample[] {
  return state.file && state.mapping ? buildSamples(state.file.table, state.mapping) : [];
}

export function canGoNext(state: WizardState): boolean {
  if (state.step === "file") return state.file !== null && state.fileError === null;
  if (state.step === "columns") return buildFrom(state).length > 0;
  return false;
}

const NEXT: Record<WizardStep, WizardStep> = { file: "columns", columns: "finish", finish: "finish" };
const PREVIOUS: Record<WizardStep, WizardStep> = { file: "file", columns: "file", finish: "columns" };

export function goNext(state: WizardState): WizardState {
  if (!canGoNext(state)) return state;
  const samples = state.step === "columns" ? buildFrom(state) : state.samples;
  return { ...state, step: NEXT[state.step], samples };
}

export function goBack(state: WizardState): WizardState {
  return { ...state, step: PREVIOUS[state.step] };
}
