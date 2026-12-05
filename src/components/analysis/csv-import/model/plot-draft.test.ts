import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import { confirmPlotDraft, openPlotDraft, placeInDraft, removeFromDraft } from "./plot-draft";
import { placeSample } from "./plot-locations";
import { createSamplesState, type SamplesState } from "./samples-state";
import type { Sample } from "./sample-types";

const POINT = { lng: -47.1, lat: -22.9 };
const OTHER = { lng: -47.2, lat: -22.8 };

function sample(id: string): Sample {
  return { id, name: id, values: initialAnalysisValues(), origin: "csv", calculated: [], status: "ok", location: null };
}

function stateOf(): SamplesState {
  const state = createSamplesState([sample("a"), sample("b")]);
  if (!state) throw new Error("expected state");
  return placeSample(state, "a", POINT);
}

describe("plot draft", () => {
  it("opens as a copy of the current positions", () => {
    expect(openPlotDraft(stateOf())).toEqual({ a: POINT, b: null });
  });

  it("CA03: placing in the draft leaves the state untouched until confirmed", () => {
    const state = stateOf();
    const draft = placeInDraft(openPlotDraft(state), "b", OTHER);
    expect(draft.b).toEqual(OTHER);
    expect(state.samples[1]?.location).toBeNull();
    expect(confirmPlotDraft(state, draft).samples[1]?.location).toEqual(OTHER);
  });

  it("CA04: removing from the draft only changes the draft", () => {
    const state = stateOf();
    const draft = removeFromDraft(openPlotDraft(state), "a");
    expect(draft.a).toBeNull();
    expect(state.samples[0]?.location).toEqual(POINT);
    expect(confirmPlotDraft(state, draft).samples[0]?.location).toBeNull();
  });

  it("cancelling is discarding the draft: state stays as it was", () => {
    const state = stateOf();
    placeInDraft(openPlotDraft(state), "b", OTHER);
    expect(state.samples.map((s) => s.location)).toEqual([POINT, null]);
  });
});
