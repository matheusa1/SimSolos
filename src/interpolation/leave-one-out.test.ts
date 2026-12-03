import { describe, expect, it } from "vitest";
import { idwInterpolator } from "./idw-interpolator";
import { leaveOneOut, leaveOneOutByElement } from "./leave-one-out";
import { sample } from "./testing/fixtures";
import type { Interpolator } from "./types";

/**
 * Four samples on the equator at lng 0, 1, 2, 4 with p = 10, 20, 30, 40 (IDW, power 2).
 * Distances are proportional to the lng gaps, so the weights are 1/gap^2:
 * - leave A out: gaps 1,2,4 -> (16*20 + 4*30 + 1*40)/21 = 480/21 = 22.857143
 * - leave B out: gaps 1,1,3 -> (9*10 + 9*30 + 1*40)/19 = 400/19 = 21.052632
 * - leave C out: gaps 2,1,2 -> (1*10 + 4*20 + 1*40)/6  = 130/6  = 21.666667
 * - leave D out: gaps 4,3,2 -> (9*10 + 16*20 + 36*30)/61 = 1490/61 = 24.426230
 */
const samples = [sample("A", 0, 0, 10), sample("B", 1, 0, 20), sample("C", 2, 0, 30), sample("D", 4, 0, 40)];
const estimates = [480 / 21, 400 / 19, 130 / 6, 1490 / 61];
const errors = estimates.map((e, i) => e - (i + 1) * 10);
const rmse = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / 4);
const mae = errors.reduce((s, e) => s + Math.abs(e), 0) / 4;

describe("leaveOneOut", () => {
  it("computes residuals, RMSE and MAE by hand-checked IDW values", () => {
    const result = leaveOneOut(idwInterpolator, samples, "p");
    expect(result.element).toBe("p");
    expect(result.n).toBe(4);
    expect(result.rmse).toBeCloseTo(rmse, 5);
    expect(result.mae).toBeCloseTo(mae, 5);
    result.residuals.forEach((r, i) => {
      expect(r.id).toBe(samples[i]?.id);
      expect(r.observed).toBe((i + 1) * 10);
      expect(r.estimated).toBeCloseTo(estimates[i] ?? NaN, 5);
      expect(r.error).toBeCloseTo(errors[i] ?? NaN, 5);
    });
  });

  it("returns an empty result with fewer than MIN_SAMPLES valued samples", () => {
    const result = leaveOneOut(idwInterpolator, samples.slice(0, 2), "p");
    expect(result).toEqual({ element: "p", n: 0, rmse: null, mae: null, residuals: [] });
  });

  it("ignores samples without a value for the element", () => {
    const withGap = [...samples, sample("E", 3, 0, undefined)];
    const result = leaveOneOut(idwInterpolator, withGap, "p");
    expect(result.n).toBe(4);
    expect(result.residuals.map((r) => r.id)).toEqual(["A", "B", "C", "D"]);
  });

  it("CT13: works with a fake interpolator, without touching IDW", () => {
    const fake: Interpolator = {
      interpolate: () => {
        throw new Error("not used");
      },
      estimate: () => 25,
    };
    const result = leaveOneOut(fake, samples, "p");
    expect(result.residuals.map((r) => r.error)).toEqual([15, 5, -5, -15]);
    expect(result.mae).toBe(10);
    expect(result.rmse).toBeCloseTo(Math.sqrt(125), 10);
  });

  it("skips samples whose estimate is null", () => {
    const fake: Interpolator = {
      interpolate: () => {
        throw new Error("not used");
      },
      estimate: (_s, _e, at) => (at.geometry.coordinates[0] === 0 ? null : 20),
    };
    const result = leaveOneOut(fake, samples, "p");
    expect(result.n).toBe(3);
    expect(result.residuals.map((r) => r.id)).toEqual(["B", "C", "D"]);
  });

  it("returns n = 0 when every estimate is null", () => {
    const fake: Interpolator = { interpolate: () => { throw new Error("not used"); }, estimate: () => null };
    expect(leaveOneOut(fake, samples, "p")).toEqual({ element: "p", n: 0, rmse: null, mae: null, residuals: [] });
  });
});

describe("leaveOneOutByElement", () => {
  it("returns one result per element, in order", () => {
    const multi = samples.map((s, i) => ({ ...s, values: { p: s.values.p, k: (i + 1) * 2 } }));
    const results = leaveOneOutByElement(idwInterpolator, multi, ["k", "p"]);
    expect(results.map((r) => r.element)).toEqual(["k", "p"]);
    expect(results[1]?.rmse).toBeCloseTo(rmse, 5);
  });
});
