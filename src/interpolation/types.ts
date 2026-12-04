import type { Feature, FeatureCollection, Point, Polygon } from "geojson";

/** Soil report values that can be interpolated, keyed like the form fields. */
export type Element = string;

/** A sampled plot: where it is and the value of each element it has (missing means no value). */
export type SamplePoint = {
  id: string;
  lng: number;
  lat: number;
  values: Readonly<Record<Element, number | undefined>>;
};

export type PropertyPolygon = Feature<Polygon>;

/** Why no surface was produced; the samples are still shown. */
export type InterpolationIssue = "tooFewSamples" | "noCells";

/** One interpolated cell: the polygon carries the estimated level in `properties.value`. */
export type SurfaceCell = Feature<Polygon, { value: number }>;

export type InterpolationResult = {
  surface: FeatureCollection<Polygon, { value: number }>;
  /** Samples that had a value for the element and took part in the estimate. */
  used: number;
  issue: InterpolationIssue | null;
  /** Every used sample has the same value, so the surface is one flat level. */
  constant: boolean;
};

/**
 * A spatial estimator. IDW today; kriging can replace it by implementing this contract.
 * Pure: no map, no React, no I/O.
 */
export interface Interpolator {
  /** Estimated level of `element` over the property, as clipped grid cells. */
  interpolate(property: PropertyPolygon, samples: readonly SamplePoint[], element: Element): InterpolationResult;
  /** Estimated level of `element` at one point from the given samples; null without enough samples. */
  estimate(samples: readonly SamplePoint[], element: Element, at: Feature<Point>): number | null;
}

/** Fewer samples with a value than this cannot support a surface. */
export const MIN_SAMPLES = 3;
