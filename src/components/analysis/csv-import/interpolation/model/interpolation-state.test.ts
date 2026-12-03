import { describe, expect, it, vi } from "vitest";
import type { Feature, Polygon } from "geojson";
import { buildColorScale } from "@/interpolation/color-scale";
import type { InterpolationResult, Interpolator } from "@/interpolation/types";
import { computeInterpolation } from "./interpolation-state";
import { makeSample } from "./sample-fixtures";

const property: Feature<Polygon> = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
};
const fakeResult: InterpolationResult = { surface: { type: "FeatureCollection", features: [] }, used: 3, issue: null, constant: false };

function fakeInterpolator() {
  const interpolate = vi.fn(() => fakeResult);
  return { interpolate, estimate: vi.fn(() => null) } satisfies Interpolator;
}

describe("computeInterpolation", () => {
  it("CA03: interpolates the positioned samples with the element's values", () => {
    const interpolator = fakeInterpolator();
    const samples = [makeSample("a", { phosphorus: "5" }), makeSample("b", { phosphorus: "7" }, null)];
    const state = computeInterpolation(interpolator, property, samples, "phosphorus");
    expect(interpolator.interpolate).toHaveBeenCalledWith(property, state.points, "phosphorus");
    expect(state.points.map((p) => p.id)).toEqual(["a"]);
    expect(state.result).toBe(fakeResult);
  });

  it("CA07: builds the scale with the mean clay of the samples", () => {
    const samples = [makeSample("a", { clayPercent: "10" }), makeSample("b", { clayPercent: "50" })];
    const state = computeInterpolation(fakeInterpolator(), property, samples, "phosphorus");
    expect(state.scale).toEqual(buildColorScale("phosphorus", 30));
  });

  it("returns no scale and an empty result, without interpolating, for an element without scale", () => {
    const interpolator = fakeInterpolator();
    const state = computeInterpolation(interpolator, property, [makeSample("a")], "sandPercent");
    expect(state.scale).toBeNull();
    expect(state.result).toMatchObject({ used: 0, issue: "tooFewSamples", constant: false });
    expect(state.result.surface.features).toEqual([]);
    expect(interpolator.interpolate).not.toHaveBeenCalled();
  });
});
