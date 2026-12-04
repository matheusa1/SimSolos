import type { Position } from "./geo-types";

/** Stable React keys: "lng,lat", plus "#n" for the n-th repetition of the same point. */
export function vertexKeys(vertices: readonly Position[]): string[] {
  const seen = new Map<string, number>();
  return vertices.map(([lng, lat]) => {
    const base = `${lng},${lat}`;
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return occurrence === 0 ? base : `${base}#${occurrence}`;
  });
}
