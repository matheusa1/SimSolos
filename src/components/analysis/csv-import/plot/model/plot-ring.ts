import type { AccountResult } from "@/server/account/with-account";
import type { GeoJsonPolygon } from "@/server/properties/property-input";
import type { Position } from "./plot-geometry-types";

export type RingLoad = { ok: true; ring: Position[] } | { ok: false };
export type GeometryLoader = (propertyId: string) => Promise<AccountResult<GeoJsonPolygon>>;

// Outer ring only; holes are ignored
export function ringOf(polygon: GeoJsonPolygon): Position[] {
  return (polygon.coordinates[0] ?? []) as Position[];
}

// A closed ring repeats its first point, so [a, b, a] is a line, not an area
const distinctCount = (ring: Position[]) => new Set(ring.map(([lng, lat]) => `${lng},${lat}`)).size;

// Any failure becomes { ok: false }; never throws
export async function loadPropertyRing(propertyId: string, loader: GeometryLoader): Promise<RingLoad> {
  try {
    const result = await loader(propertyId);
    if (!result.ok) return { ok: false };
    const ring = ringOf(result.data);
    return distinctCount(ring) >= 3 ? { ok: true, ring } : { ok: false };
  } catch {
    return { ok: false };
  }
}
