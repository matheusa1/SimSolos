"use client";

import type { InterpolationState } from "./model/interpolation-state";
import { useSurfaceLayer } from "./use-surface-layer";

/** Paints the interpolated cells with the element's color scale; renders nothing in the React tree. */
export function SurfaceLayer({ state }: { state: InterpolationState }) {
  const { scale, result } = state;
  useSurfaceLayer(result.surface, scale);
  return null;
}
