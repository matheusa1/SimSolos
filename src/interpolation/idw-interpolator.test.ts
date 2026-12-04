import { describe, expect, it } from "vitest";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import centroid from "@turf/centroid";
import { point } from "@turf/helpers";
import { idwInterpolator } from "./idw-interpolator";
import { MAX_CELLS } from "./grid-size";
import { hugeProperty, lShapeProperty, sample, squareProperty, threeSamples } from "./testing/fixtures";

const values = (r: ReturnType<typeof idwInterpolator.interpolate>) => r.surface.features.map((f) => f.properties.value);

describe("idwInterpolator.interpolate", () => {
  it("CA03: reports tooFewSamples with an empty surface under 3 samples", () => {
    const r = idwInterpolator.interpolate(squareProperty, threeSamples().slice(0, 2), "p");
    expect(r).toMatchObject({ issue: "tooFewSamples", used: 2, constant: false });
    expect(r.surface.features).toHaveLength(0);
  });

  it("CA03: ignores samples without a finite value and counts used", () => {
    const samples = [...threeSamples(), sample("x", -46.995, -14.995), sample("y", -46.995, -14.995, NaN)];
    const r = idwInterpolator.interpolate(squareProperty, samples, "p");
    expect(r.used).toBe(3);
    expect(r.issue).toBeNull();
  });

  it("CA04: equal values give a constant surface", () => {
    const r = idwInterpolator.interpolate(squareProperty, threeSamples(5, 5, 5), "p");
    expect(r.constant).toBe(true);
    expect(values(r).length).toBeGreaterThan(0);
    values(r).forEach((v) => expect(v).toBeCloseTo(5));
  });

  it("CA05: keeps only cells inside an L-shaped property", () => {
    const r = idwInterpolator.interpolate(lShapeProperty, threeSamples(), "p");
    expect(r.surface.features.length).toBeGreaterThan(0);
    r.surface.features.forEach((c) => expect(booleanPointInPolygon(centroid(c), lShapeProperty)).toBe(true));
  });

  it("CA05: covers the whole property, not only the samples box", () => {
    const r = idwInterpolator.interpolate(squareProperty, threeSamples(), "p");
    const lats = r.surface.features.map((c) => centroid(c).geometry.coordinates[1] ?? 0);
    expect(Math.max(...lats)).toBeGreaterThan(-14.9915);
  });

  it("CA06: cell values stay between sample min and max", () => {
    const r = idwInterpolator.interpolate(squareProperty, threeSamples(), "p");
    values(r).forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(v).toBeLessThanOrEqual(30 + 1e-9);
    });
  });

  it("CA06: no NaN when a cell centroid coincides with a sample", () => {
    const first = idwInterpolator.interpolate(squareProperty, threeSamples(), "p").surface.features[0]!;
    const [lng, lat] = centroid(first).geometry.coordinates as [number, number];
    const r = idwInterpolator.interpolate(squareProperty, [...threeSamples(), sample("d", lng, lat, 99)], "p");
    expect(values(r).every(Number.isFinite)).toBe(true);
    expect(r.surface.features[0]?.properties.value).toBe(99);
  });

  it("CA10: respects MAX_CELLS on a large property", () => {
    const r = idwInterpolator.interpolate(hugeProperty, threeSamples(), "p");
    expect(r.surface.features.length).toBeLessThanOrEqual(MAX_CELLS);
  });
});

describe("idwInterpolator.estimate", () => {
  it("returns null under 3 valued samples", () => {
    expect(idwInterpolator.estimate(threeSamples().slice(0, 2), "p", point([-46.995, -14.995]))).toBeNull();
  });

  it("returns the sample value when the point coincides with it", () => {
    expect(idwInterpolator.estimate(threeSamples(), "p", point([-46.999, -14.999]))).toBe(10);
  });

  it("CA06: matches the cell value at the cell centroid", () => {
    const cell = idwInterpolator.interpolate(squareProperty, threeSamples(), "p").surface.features[5]!;
    const est = idwInterpolator.estimate(threeSamples(), "p", centroid(cell));
    expect(est).toBeCloseTo(cell.properties.value, 6);
  });
});
