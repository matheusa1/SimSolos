"use client";

import { ptBR } from "@/i18n/pt-BR";
import { enterAverage } from "./model/samples-average-mode";
import type { SamplesState } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";

type AverageDeps = SampleLoaderDeps & {
  state: SamplesState | null;
  setState: (state: SamplesState) => void;
  load: (state: SamplesState) => void;
  averageMode: boolean;
  setAverageMode: (on: boolean) => void;
  setNotice: (notice: string) => void;
};

const texts = ptBR.csvImport.samples.average;

/** Saves the form edits, shows the average on the form and interprets it; nothing happens when it is unavailable. */
function turnOn(deps: AverageDeps, current: SamplesState) {
  const entered = enterAverage(current, deps.values);
  if (!entered) return;
  deps.setState(entered.state);
  deps.setAverageMode(true);
  deps.setNotice("");
  deps.setValues(entered.average.values);
  deps.updateSource({ type: "averageShown" });
  deps.clearOutcome();
  deps.interpret(entered.average.values);
}

/** Back to the selected sample, as the loader shows it. */
function turnOff(deps: AverageDeps, current: SamplesState) {
  deps.setAverageMode(false);
  deps.load(current);
  deps.setNotice(texts.deactivated);
}

/** Turns the average of the valid samples on or off. */
export function useSamplesAverage(deps: AverageDeps) {
  return {
    toggleAverage: (on: boolean) => {
      if (!deps.state || on === deps.averageMode) return;
      if (on) turnOn(deps, deps.state);
      else turnOff(deps, deps.state);
    },
    /** Turns the average off without reloading: the form (e.g. just cleared) stays as it is. */
    resetAverage: () => {
      deps.setAverageMode(false);
      deps.setNotice("");
    },
  };
}
