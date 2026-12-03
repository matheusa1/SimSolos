import bbox from "@turf/bbox";
import type { FeatureCollection, Polygon } from "geojson";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import type { Selection } from "./selection";

/** [[west, south], [east, north]], as MapLibre's fitBounds takes it. */
export type MapBounds = [[number, number], [number, number]];

export type PropertyFeatureProperties = { id: string; selected: boolean };

export type PropertyFeatureCollection = FeatureCollection<Polygon, PropertyFeatureProperties>;

/** Outlines of all properties, flagging the selected one (CA03, CA04). */
export function propertyFeatures(items: PropertyMapItem[], selection: Selection): PropertyFeatureCollection {
  return {
    type: "FeatureCollection",
    features: items.map(({ id, polygon }) => ({
      type: "Feature",
      geometry: polygon,
      properties: { id, selected: id === selection },
    })),
  };
}

function boundsOf(geometry: Polygon | PropertyFeatureCollection): MapBounds {
  const [west, south, east, north] = bbox(geometry);
  return [[west, south], [east, north]];
}

export function propertyBounds(item: PropertyMapItem): MapBounds {
  return boundsOf(item.polygon);
}

/** Bounds enclosing every property, or null when there is none to frame. */
export function propertiesBounds(items: PropertyMapItem[]): MapBounds | null {
  return items.length === 0 ? null : boundsOf(propertyFeatures(items, null));
}

/** [longitude, latitude] of the popup: the center of the property bounds. */
export function popupAnchor(item: PropertyMapItem): [number, number] {
  const [[west, south], [east, north]] = propertyBounds(item);
  return [(west + east) / 2, (south + north) / 2];
}
