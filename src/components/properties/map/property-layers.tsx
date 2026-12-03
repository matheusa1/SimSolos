"use client";

import { useMemo, type ComponentProps } from "react";
import { MapGeoJSON } from "@/components/ui/map";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { propertyFeatures, type PropertyFeatureProperties } from "./model/geometry";
import type { Selection } from "./model/selection";

type Paint = ComponentProps<typeof MapGeoJSON>;

// MapLibre paint cannot read CSS variables; the color mirrors the primary token, as in the other maps.
// The selected outline also gets thicker, so it does not depend on color.
const FILL: Paint["fillPaint"] = { "fill-color": "#2563eb", "fill-opacity": ["case", ["get", "selected"], 0.4, 0.15] };
const LINE: Paint["linePaint"] = { "line-color": "#2563eb", "line-width": ["case", ["get", "selected"], 5, 2] };

type PropertyLayersProps = { items: PropertyMapItem[]; selection: Selection; onSelect: (id: string) => void };

/** Outlines of all properties; clicking one selects it (CA03, CA07). */
export function PropertyLayers({ items, selection, onSelect }: PropertyLayersProps) {
  const data = useMemo(() => propertyFeatures(items, selection), [items, selection]);
  return (
    <MapGeoJSON<PropertyFeatureProperties>
      id="properties"
      data={data}
      fillPaint={FILL}
      linePaint={LINE}
      interactive
      onClick={({ feature }) => onSelect(feature.properties.id)}
    />
  );
}
