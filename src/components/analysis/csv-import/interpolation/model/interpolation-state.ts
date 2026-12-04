import { buildColorScale, hasScale, type ColorScale } from "@/interpolation/color-scale";
import type { InterpolationResult, Interpolator, PropertyPolygon, SamplePoint } from "@/interpolation/types";
import type { Sample } from "../../model/sample-types";
import { meanClay } from "./elements";
import { toSamplePoints } from "./sample-points";

export type InterpolationState = { points: SamplePoint[]; scale: ColorScale | null; result: InterpolationResult };

/** Nothing to draw. Without a scale there are no colors to paint, so the surface is not even tried. */
const EMPTY_RESULT: InterpolationResult = {
  surface: { type: "FeatureCollection", features: [] },
  used: 0,
  issue: "tooFewSamples",
  constant: false,
};

/**
 * Surface, scale and markers of one element. Elements without a scale are not interpolated (the
 * selector never offers them): the result is empty with "tooFewSamples", the closest existing issue.
 */
export function computeInterpolation(
  interpolator: Interpolator,
  property: PropertyPolygon,
  samples: readonly Sample[],
  element: string,
): InterpolationState {
  const points = toSamplePoints(samples);
  if (!hasScale(element)) return { points, scale: null, result: EMPTY_RESULT };
  const scale = buildColorScale(element, meanClay(points));
  return { points, scale, result: interpolator.interpolate(property, points, element) };
}
