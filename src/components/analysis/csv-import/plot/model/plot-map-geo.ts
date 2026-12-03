import type { Position } from "./plot-geometry-types";

/** The slice of the MapLibre map these helpers need. */
type Unprojector = { unproject: (point: [number, number]) => { lng: number; lat: number } };
type Centered = { getCenter: () => { lng: number; lat: number } };

export type RingBounds = [[number, number], [number, number]];

export function ringGeoJson(ring: Position[]): GeoJSON.Feature<GeoJSON.Polygon> {
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

export function ringBounds(ring: Position[]): RingBounds {
  const lngs = ring.map(([lng]) => lng);
  const lats = ring.map(([, lat]) => lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

/** Converts a screen point (client coordinates) into lng/lat, relative to the map canvas. */
export function dropPoint(map: Unprojector, canvasRect: { left: number; top: number }, clientX: number, clientY: number): Position {
  const { lng, lat } = map.unproject([clientX - canvasRect.left, clientY - canvasRect.top]);
  return [lng, lat];
}

export function centerPoint(map: Centered | null): Position | null {
  if (!map) return null;
  const { lng, lat } = map.getCenter();
  return [lng, lat];
}
