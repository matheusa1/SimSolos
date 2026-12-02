"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerLabel,
  useMap,
  type MapViewport,
} from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import type { MapPoint } from "./map-point";

const INITIAL_VIEWPORT: MapViewport = {
  center: [-51.5, -24.5],
  zoom: 6,
  bearing: 0,
  pitch: 0,
};

const OPEN_STREET_MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";
const mapPointKeys = new WeakMap<MapPoint, number>();
let nextMapPointKey = 0;

function getMapPointKey(point: MapPoint | null) {
  if (!point) return "initial";
  let key = mapPointKeys.get(point);
  if (key === undefined) {
    key = nextMapPointKey++;
    mapPointKeys.set(point, key);
  }
  return key;
}

interface MapPointMapProps {
  point: MapPoint | null;
}

/** Reusable map view. It only knows about its optional point, never the form or navigation. */
export function MapPointMap({ point }: MapPointMapProps) {
  const mapKey = getMapPointKey(point);
  return <MapCanvas key={mapKey} point={point} />;
}

function MapCanvas({ point }: MapPointMapProps) {
  const [viewport, setViewport] = useState<MapViewport>(() =>
    point
      ? { ...INITIAL_VIEWPORT, center: [point.x, point.y], zoom: 13 }
      : INITIAL_VIEWPORT,
  );

  const handleViewportChange = useCallback((nextViewport: MapViewport) => {
    setViewport(nextViewport);
  }, []);

  return (
    <div role="region" aria-label={ptBR.common.map.mapLabel} className="relative h-full min-h-64 w-full overflow-hidden rounded-lg border bg-muted">
      <Map
        className="absolute inset-0"
        styles={{ light: OPEN_STREET_MAP_STYLE, dark: OPEN_STREET_MAP_STYLE }}
        viewport={viewport}
        onViewportChange={handleViewportChange}
      >
        <ResizeMapAfterMount />
        {point ? (
          <MapMarker longitude={point.x} latitude={point.y}>
            <MarkerContent>
              <span
                aria-label={point.name}
                className="block size-4 rounded-full border-2 border-white bg-primary shadow-lg"
              />
              <MarkerLabel className="max-w-48 truncate rounded bg-background px-2 py-1 text-xs shadow-md">
                {point.name}
              </MarkerLabel>
            </MarkerContent>
          </MapMarker>
        ) : null}
      </Map>
      {point ? (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm">
          <p className="font-medium">{point.name}</p>
          <p className="text-muted-foreground">
            {ptBR.common.map.pointCoordinates}: {point.x}, {point.y}
          </p>
        </div>
      ) : (
        <p className="pointer-events-none absolute inset-x-12 top-3 z-10 rounded-md border bg-background/95 px-3 py-2 text-center text-xs text-muted-foreground shadow-sm">
          {ptBR.common.map.initialMapDescription}
        </p>
      )}
    </div>
  );
}

/** Re-measure after the dialog has committed the map container to the client layout. */
export function ResizeMapAfterMount() {
  const { map } = useMap();

  useEffect(() => {
    if (!map) return;
    const frame = window.requestAnimationFrame(() => map.resize());
    return () => window.cancelAnimationFrame(frame);
  }, [map]);

  return null;
}
