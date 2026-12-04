/** GeoJSON position as [longitude, latitude]. */
export type Position = [number, number];

/** Plain object (not null, not an array). */
export function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

function isPosition(raw: unknown): raw is Position {
  return Array.isArray(raw) && raw.length === 2 && raw.every((n) => typeof n === "number" && Number.isFinite(n));
}

/**
 * Reads the single outer ring of an untrusted GeoJSON Polygon.
 * Returns null when the shape is not a Polygon with exactly one ring of finite [lon, lat] numbers.
 */
export function readSingleRing(raw: unknown): Position[] | null {
  if (!isRecord(raw) || raw.type !== "Polygon") return null;
  const { coordinates } = raw;
  if (!Array.isArray(coordinates) || coordinates.length !== 1) return null;
  const [outer] = coordinates;
  if (!Array.isArray(outer) || !outer.every(isPosition)) return null;
  return outer.map(([lon, lat]) => [lon, lat]);
}

/** True when every position lies inside the WGS84 bounds (lon in [-180, 180], lat in [-90, 90]). */
export function isWithinWorld(ring: Position[]): boolean {
  return ring.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90);
}

export function samePosition(a: Position, b: Position): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/** True when the ring ends where it starts. */
export function isClosed(ring: Position[]): boolean {
  const [first] = ring;
  const last = ring.at(-1);
  return first !== undefined && last !== undefined && samePosition(first, last);
}

/** Segment between two consecutive positions. */
export type Edge = [Position, Position];

/** Consecutive position pairs; a closed ring of n positions has n - 1 edges. */
export function edgesOf(ring: Position[]): Edge[] {
  return ring.slice(1).map((end, i): Edge => [ring[i] ?? end, end]);
}
