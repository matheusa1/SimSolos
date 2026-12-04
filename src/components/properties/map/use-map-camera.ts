"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { MapPoint } from "@/components/map/map-point";
import { useMap } from "@/components/ui/map";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { propertiesBounds, propertyBounds } from "./model/geometry";

const PADDING = 48;
const MAX_ZOOM = 15;
const POINT_ZOOM = 13;

/** Frames all properties the first time there are any, including after a retry (CA03). */
export function useFrameProperties(items: PropertyMapItem[]) {
  const { map } = useMap();
  const framed = useRef(false);
  useEffect(() => {
    const bounds = propertiesBounds(items);
    if (!map || !bounds || framed.current) return;
    framed.current = true;
    map.fitBounds(bounds, { padding: PADDING, maxZoom: MAX_ZOOM, duration: 0 });
  }, [map, items]);
}

/** Flies to the selected property, bringing the map into view when the layout is stacked (CA04). */
export function useFlyToSelected(selected: PropertyMapItem | null, visit: number) {
  const { map } = useMap();
  const fly = useEffectEvent(() => {
    if (!map || !selected) return;
    map.getContainer().scrollIntoView({ block: "nearest" });
    // The property goes to the lower half, leaving room above its center for the popup.
    const top = Math.round(map.getContainer().clientHeight / 2);
    const padding = { top, bottom: PADDING / 2, left: PADDING, right: PADDING };
    map.fitBounds(propertyBounds(selected), { padding, maxZoom: MAX_ZOOM });
  });
  useEffect(() => fly(), [map, selected?.id, visit]);
}

/** Flies to each newly submitted coordinates point (CA13). */
export function useFlyToPoint(point: MapPoint | null) {
  const { map } = useMap();
  useEffect(() => {
    if (!map || !point) return;
    map.getContainer().scrollIntoView({ block: "nearest" });
    map.flyTo({ center: [point.x, point.y], zoom: POINT_ZOOM });
  }, [map, point]);
}
