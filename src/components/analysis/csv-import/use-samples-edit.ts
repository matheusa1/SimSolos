"use client";

import { addBlockedReason, addedSample, emptyFormValues, newSamplingMessage, removedSample, renamedSample, type SamplesScreen } from "./model/samples-actions";
import { canDeleteSample } from "./model/samples-edit";
import { editedState } from "./model/sampling-sync-snapshot";
import type { LinkedProperty } from "./model/property-link";
import type { SamplesState } from "./model/samples-state";
import type { SampleLoaderDeps } from "./use-sample-loader";

export type SamplesEditDeps = SampleLoaderDeps &
  Omit<SamplesScreen, "values"> & {
    setState: (state: SamplesState) => void;
    setAverageMode: (on: boolean) => void;
    setFormDetached: (detached: boolean) => void;
    setNotice: (notice: string) => void;
    load: (state: SamplesState) => void;
    linkedProperty: LinkedProperty | null;
    /** Whether closing the current sampling loses nothing: it is saved in the history. */
    currentStaysSaved: () => boolean;
    createManualSampling: (state: SamplesState, linked: LinkedProperty | null) => void;
    closeSampling: () => void;
    /** Takes the sampling off the screen, announcing the message. */
    clearSampling: (message: string) => void;
  };

/** Shows the selected sample of the new list on the form, leaving the average. */
function show(deps: SamplesEditDeps, state: SamplesState) {
  deps.setAverageMode(false);
  deps.load(state);
}

function add(deps: SamplesEditDeps) {
  const added = addedSample(deps);
  if (!added) return;
  deps.setState(added.state);
  deps.setNotice("");
  if (added.born) deps.createManualSampling(added.state, deps.linkedProperty);
  show(deps, added.state);
}

function remove(deps: SamplesEditDeps, id: string) {
  const removed = removedSample(deps, id);
  if (!removed) return;
  deps.setState(removed.state);
  deps.setNotice("");
  if (removed.load) show(deps, removed.state);
}

function rename(deps: SamplesEditDeps, id: string, name: string): boolean {
  const renamed = renamedSample(deps, id, name);
  if (!renamed) return false;
  deps.setState(renamed.state);
  if (renamed.source) deps.updateSource({ type: "sampleLoaded", sample: renamed.source });
  return true;
}

/** Closes the sampling, which stays saved, and goes back to an empty report (CA10). */
function startOver(deps: SamplesEditDeps) {
  // Read before closing: afterwards there is no open sampling to ask about.
  const message = newSamplingMessage(deps.currentStaysSaved());
  deps.closeSampling();
  deps.clearSampling(message);
  deps.setAverageMode(false);
  deps.setFormDetached(false);
  deps.setValues(emptyFormValues(deps.values.targetBaseSaturation));
  deps.updateSource({ type: "formCleared" });
  deps.clearOutcome();
}

/** Writes what is typed into the selected sample, before something reads the samples themselves. */
function persistForm({ state, values, averageMode, formDetached, setState }: SamplesEditDeps) {
  if (state) setState(editedState(state, values, averageMode || formDetached));
}

/** Glue only: what each change does to the list is decided by the model. */
export function useSamplesEdit(deps: SamplesEditDeps) {
  return {
    addSample: () => add(deps),
    addBlockedReason: addBlockedReason(deps.state),
    removeSample: (id: string) => remove(deps, id),
    /** False when the name is refused (blank). */
    renameSample: (id: string, name: string) => rename(deps, id, name),
    canRemoveSample: deps.state !== null && canDeleteSample(deps.state),
    newSampling: () => startOver(deps),
    persistForm: () => persistForm(deps),
  };
}
