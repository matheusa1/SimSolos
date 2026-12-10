import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import { clearLocations, clearLocationsOnLinkChange, placeSample, plotProgress, removeSample } from "./plot-locations";
import { createSamplesState, replaceSamples, updateSelectedValues, type SamplesState } from "./samples-state";
import type { Sample } from "./sample-types";

function sample(id: string): Sample {
  return { id, name: id, values: initialAnalysisValues(), origin: "csv", calculated: [], status: "ok", location: null };
}

function stateOf(): SamplesState {
  const state = createSamplesState([sample("a"), sample("b")]);
  if (!state) throw new Error("expected state");
  return state;
}

const POINT = { lng: -47.1, lat: -22.9 };
const locationOf = (state: SamplesState, id: string) => state.samples.find((s) => s.id === id)?.location;

describe("plot locations", () => {
  it("CA03: places a sample and counts progress", () => {
    const state = placeSample(stateOf(), "a", POINT);
    expect(locationOf(state, "a")).toEqual(POINT);
    expect(plotProgress(state)).toEqual({ placed: 1, pending: 1 });
  });

  it("CA04: removing a position returns the sample to null", () => {
    const state = removeSample(placeSample(stateOf(), "a", POINT), "a");
    expect(locationOf(state, "a")).toBeNull();
    expect(plotProgress(state)).toEqual({ placed: 0, pending: 2 });
  });

  it("CA05: editing values keeps the position", () => {
    const placed = placeSample(stateOf(), "a", POINT);
    expect(locationOf(updateSelectedValues(placed, initialAnalysisValues()), "a")).toEqual(POINT);
  });

  it("CA08: a replaced sampling starts without positions", () => {
    const replaced = replaceSamples([sample("x")]);
    expect(replaced && plotProgress(replaced)).toEqual({ placed: 0, pending: 1 });
  });

  it("CA08: clears all positions", () => {
    expect(plotProgress(clearLocations(placeSample(stateOf(), "a", POINT))).placed).toBe(0);
  });

  describe("CA08: clearLocationsOnLinkChange", () => {
    const placed = placeSample(stateOf(), "a", POINT);
    const one = { id: "p1", name: "P1" };
    const two = { id: "p2", name: "P2" };

    it("clears when the property changes", () => {
      const next = clearLocationsOnLinkChange(placed, one, two);
      expect(next && plotProgress(next).placed).toBe(0);
    });
    it("clears when the link is removed", () => {
      const next = clearLocationsOnLinkChange(placed, one, null);
      expect(next && plotProgress(next).placed).toBe(0);
    });
    it("keeps when it is the same property", () => {
      expect(clearLocationsOnLinkChange(placed, one, { ...one })).toBe(placed);
    });
    it("keeps a null state", () => {
      expect(clearLocationsOnLinkChange(null, one, two)).toBeNull();
    });
  });
});
