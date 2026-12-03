import { SCALE_ELEMENTS } from "@/interpolation/color-scale";
import type { SamplePoint } from "@/interpolation/types";

/** Scale elements with at least one numeric value among the points, in scale order. */
export function availableElements(points: readonly SamplePoint[]): string[] {
  return SCALE_ELEMENTS.filter((element) => points.some((point) => point.values[element] !== undefined));
}

/** Mean clay content of the points that have it; picks the phosphorus band. Null without clay data. */
export function meanClay(points: readonly SamplePoint[]): number | null {
  const clays = points.map((point) => point.values.clayPercent).filter((clay): clay is number => clay !== undefined);
  if (clays.length === 0) return null;
  return clays.reduce((sum, clay) => sum + clay, 0) / clays.length;
}

/** The chosen element while it is still offered; otherwise the first one, or null when none is. */
export function resolveElement(chosen: string | null, available: readonly string[]): string | null {
  if (chosen !== null && available.includes(chosen)) return chosen;
  return available[0] ?? null;
}
