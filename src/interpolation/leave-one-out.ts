import { point } from "@turf/helpers";
import { MIN_SAMPLES, type Element, type Interpolator, type SamplePoint } from "./types";

export type Residual = { id: string; observed: number; estimated: number; /** estimated - observed */ error: number };

export type LeaveOneOutResult = {
  element: Element;
  /** Samples that produced an estimate and entered the metrics. */
  n: number;
  rmse: number | null;
  mae: number | null;
  residuals: Residual[];
};

const emptyResult = (element: Element): LeaveOneOutResult => ({ element, n: 0, rmse: null, mae: null, residuals: [] });

const hasValue = (s: SamplePoint, element: Element) => {
  const v = s.values[element];
  return typeof v === "number" && Number.isFinite(v);
};

function residualFor(
  interpolator: Interpolator,
  valued: readonly SamplePoint[],
  target: SamplePoint,
  element: Element,
): Residual | null {
  const others = valued.filter((s) => s !== target);
  const estimated = interpolator.estimate(others, element, point([target.lng, target.lat]));
  if (estimated === null) return null;
  const observed = target.values[element] as number;
  return { id: target.id, observed, estimated, error: estimated - observed };
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Leave-one-out cross-validation: each sample is estimated from the others.
 * Takes no property because `Interpolator.estimate` does not need one.
 */
export function leaveOneOut(
  interpolator: Interpolator,
  samples: readonly SamplePoint[],
  element: Element,
): LeaveOneOutResult {
  const valued = samples.filter((s) => hasValue(s, element));
  if (valued.length < MIN_SAMPLES) return emptyResult(element);
  const residuals = valued.flatMap((target) => residualFor(interpolator, valued, target, element) ?? []);
  if (residuals.length === 0) return emptyResult(element);
  const errors = residuals.map((r) => r.error);
  return {
    element,
    n: residuals.length,
    rmse: Math.sqrt(mean(errors.map((e) => e * e))),
    mae: mean(errors.map(Math.abs)),
    residuals,
  };
}

export function leaveOneOutByElement(
  interpolator: Interpolator,
  samples: readonly SamplePoint[],
  elements: readonly Element[],
): LeaveOneOutResult[] {
  return elements.map((element) => leaveOneOut(interpolator, samples, element));
}
