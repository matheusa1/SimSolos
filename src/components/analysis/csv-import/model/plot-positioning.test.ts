import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import type { LinkedProperty } from "./property-link";
import { plotTarget, plotConfirmEffects } from "./plot-positioning";
import type { Sample } from "./sample-types";
import { createSamplesState, selectSample } from "./samples-state";

const sample = (id: string, extra: Partial<Sample> = {}): Sample => ({
  id, name: `Talhão ${id}`, values: initialAnalysisValues(), calculated: [], status: "ok", location: null, ...extra,
});
const PROPERTY: LinkedProperty = { id: "p1", name: "Fazenda Boa Vista" };
const state = createSamplesState([sample("a"), sample("b")])!;
const placed = (id: string, lng: number) => ({
  ...state,
  samples: state.samples.map((item) => (item.id === id ? { ...item, location: { lng, lat: 1 } } : item)),
});

describe("plot target (CA01)", () => {
  it("is available for a signed-in user with a sampling linked to a property", () => {
    expect(plotTarget(true, PROPERTY, state)).toEqual({ linked: PROPERTY, state });
  });

  it.each([
    ["a visitor", false, PROPERTY, state],
    ["no linked property", true, null, state],
    ["no sampling", true, PROPERTY, null],
  ])("is unavailable for %s", (_case, authenticated, linked, current) => {
    expect(plotTarget(authenticated, linked, current)).toBeNull();
  });
});

describe("plot confirm effects (CA09)", () => {
  it("re-syncs the source and reinterprets when the selected plot got a new position", () => {
    const effects = plotConfirmEffects(state, placed("a", 5), false);
    expect(effects.source).toEqual({ type: "sampleLoaded", sample: expect.objectContaining({ id: "a", location: { lng: 5, lat: 1 } }) });
    expect(effects.reinterpret).toBe(true);
  });

  it("re-syncs the source but does not reinterpret when the selected plot did not change", () => {
    const effects = plotConfirmEffects(state, placed("b", 5), false);
    expect(effects.source).not.toBeNull();
    expect(effects.reinterpret).toBe(false);
  });

  it("does not reinterpret an incomplete plot, which waits for the user", () => {
    const incomplete = { ...state, samples: [sample("a", { status: "incomplete" })] };
    const after = { ...incomplete, samples: [sample("a", { status: "incomplete", location: { lng: 1, lat: 1 } })] };
    expect(plotConfirmEffects(incomplete, after, false)).toMatchObject({ reinterpret: false });
  });

  it("does nothing while the average is shown: positions never apply to it", () => {
    expect(plotConfirmEffects(state, placed("a", 5), true)).toEqual({ source: null, reinterpret: false });
  });

  it("follows the selected plot, not the first", () => {
    const onB = selectSample(state, "b");
    const after = { ...onB, samples: placed("b", 7).samples };
    expect(plotConfirmEffects(onB, after, false).source).toMatchObject({ sample: { id: "b" } });
  });
});
