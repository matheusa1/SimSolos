"use client";

import { useEffect, useMemo, type RefObject } from "react";
import { ResizeMapAfterMount } from "@/components/map/resize-map-after-mount";
import { Map, MapGeoJSON, useMap, type MapRef } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { ringBounds, ringGeoJson } from "@/components/analysis/csv-import/plot/model/plot-map-geo";
import type { Position } from "@/components/analysis/csv-import/plot/model/plot-geometry-types";
import type { PlotApi } from "./plot-api";
import { PlotMarker } from "./plot-marker";
import { useMapDrop } from "./use-map-drop";

const texts = ptBR.csvImport.samples.plot;
const OPEN_FREE_MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";
const MAP_STYLES = { light: OPEN_FREE_MAP_STYLE, dark: OPEN_FREE_MAP_STYLE };
const PARANA_CENTER: [number, number] = [-51.5, -24.5];
/** Room for the point names, which are centred above each point, near the property border. */
const FIT_PADDING = 56;

/** Frames the property once, when its ring is available. */
function FitToRing({ ring }: { ring: Position[] }) {
  const { map } = useMap();
  useEffect(() => {
    map?.fitBounds(ringBounds(ring), { padding: FIT_PADDING, duration: 0 });
  }, [map, ring]);
  return null;
}

// MapLibre paint cannot read CSS variables; these mirror the primary token, as in the polygon drawing map.
const PROPERTY_FILL = { "fill-color": "#2563eb", "fill-opacity": 0.2 };
const PROPERTY_LINE = { "line-color": "#2563eb", "line-width": 2 };

function PropertyLayer({ ring }: { ring: Position[] }) {
  const data = useMemo(() => ringGeoJson(ring), [ring]);
  return (
    <>
      <MapGeoJSON id="plot-property" data={data} fillPaint={PROPERTY_FILL} linePaint={PROPERTY_LINE} />
      <FitToRing ring={ring} />
    </>
  );
}

function Markers({ plot }: { plot: PlotApi }) {
  const { draft } = plot.session;
  return plot.tray.map((item) => {
    const location = draft[item.id];
    if (!location) return null;
    return <PlotMarker key={item.id} id={item.id} name={item.name} lng={location.lng} lat={location.lat} plot={plot} />;
  });
}

type PlotMapProps = {
  propertyName: string;
  plot: PlotApi;
  mapRef: RefObject<MapRef | null>;
};

/** Labelled map with the property polygon, one marker per placed plot, and the tray's drop target. */
export function PlotMap({ propertyName, plot, mapRef }: PlotMapProps) {
  const drop = useMapDrop(mapRef, plot.place);
  return (
    <div
      role="region"
      aria-label={fillTemplate(texts.mapLabel, { property: propertyName })}
      onDragOver={drop.onDragOver}
      onDrop={drop.onDrop}
      className="relative h-[40dvh] min-h-48 w-full overflow-hidden rounded-lg border bg-muted md:h-[50dvh]"
    >
      <Map ref={mapRef} className="absolute inset-0" styles={MAP_STYLES} center={PARANA_CENTER} zoom={6}>
        <ResizeMapAfterMount />
        <PropertyLayer ring={plot.session.ring} />
        <Markers plot={plot} />
      </Map>
    </div>
  );
}
