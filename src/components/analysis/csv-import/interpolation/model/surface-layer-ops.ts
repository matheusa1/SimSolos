import type { FeatureCollection } from "geojson";
import type * as MapLibreGL from "maplibre-gl";
import { stepExpression, type ColorScale } from "@/interpolation/color-scale";

export const SURFACE_ID = "interpolation-surface";
const SURFACE_OPACITY = 0.7;
// MapLibre paint cannot read CSS variables; the layer stays invisible until a scale gives it colors.
const NO_COLOR = "rgba(0, 0, 0, 0)";

export const EMPTY_SURFACE: FeatureCollection = { type: "FeatureCollection", features: [] };

function fillColor(scale: ColorScale | null) {
  return scale ? stepExpression(scale) : NO_COLOR;
}

function addSurface(map: MapLibreGL.Map, data: FeatureCollection, scale: ColorScale | null): void {
  map.addSource(SURFACE_ID, { type: "geojson", data });
  map.addLayer({
    id: SURFACE_ID,
    type: "fill",
    source: SURFACE_ID,
    paint: { "fill-color": fillColor(scale) as never, "fill-opacity": SURFACE_OPACITY },
  });
}

/**
 * Brings the map to show `data` painted by `scale`. Adds the source and layer only when missing
 * (first call, or after a style change dropped them); otherwise it just updates data and color.
 */
export function syncSurface(map: MapLibreGL.Map, data: FeatureCollection, scale: ColorScale | null): void {
  const source = map.getSource(SURFACE_ID) as MapLibreGL.GeoJSONSource | undefined;
  if (!source || !map.getLayer(SURFACE_ID)) {
    removeSurface(map);
    addSurface(map, data, scale);
    return;
  }
  source.setData(data as never);
  map.setPaintProperty(SURFACE_ID, "fill-color", fillColor(scale) as never);
}

export function removeSurface(map: MapLibreGL.Map): void {
  try {
    if (map.getLayer(SURFACE_ID)) map.removeLayer(SURFACE_ID);
    if (map.getSource(SURFACE_ID)) map.removeSource(SURFACE_ID);
  } catch {
    // the style may be mid-reload
  }
}
