"use client";

import { useEffect, useMemo } from "react";
import { ResizeMapAfterMount } from "@/components/map/resize-map-after-mount";
import { Map, MapGeoJSON, useMap } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { ringBounds, ringGeoJson } from "@/components/analysis/csv-import/plot/model/plot-map-geo";
import type { Position } from "@/components/analysis/csv-import/plot/model/plot-geometry-types";
import type { Sample } from "../model/sample-types";
import { elementDisplayName } from "./model/legend-items";
import type { InterpolationState } from "./model/interpolation-state";
import { SampleMarker } from "./sample-marker";
import { SurfaceLayer } from "./surface-layer";

const texts = ptBR.interpolation.map;
const OPEN_FREE_MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";
const MAP_STYLES = { light: OPEN_FREE_MAP_STYLE, dark: OPEN_FREE_MAP_STYLE };
const PARANA_CENTER: [number, number] = [-51.5, -24.5];
/** Room for the point names, which are centred above each point, near the property border. */
const FIT_PADDING = 56;

// MapLibre paint cannot read CSS variables; these mirror the primary token, as in the plot map.
const PROPERTY_FILL = { "fill-color": "#2563eb", "fill-opacity": 0.1 };
const PROPERTY_LINE = { "line-color": "#2563eb", "line-width": 2 };

function FitToRing({ ring }: { ring: Position[] }) {
  const { map } = useMap();
  useEffect(() => {
    map?.fitBounds(ringBounds(ring), { padding: FIT_PADDING, duration: 0 });
  }, [map, ring]);
  return null;
}

function PropertyOutline({ ring }: { ring: Position[] }) {
  const data = useMemo(() => ringGeoJson(ring), [ring]);
  return (
    <>
      <MapGeoJSON id="interpolation-property" data={data} fillPaint={PROPERTY_FILL} linePaint={PROPERTY_LINE} />
      <FitToRing ring={ring} />
    </>
  );
}

type InterpolationMapProps = {
  ring: Position[];
  propertyName: string;
  /** Positioned samples. */
  samples: Sample[];
  element: string;
  state: InterpolationState;
};

/** Labelled map: property outline, interpolated surface under it, and one fixed marker per sample. */
export function InterpolationMap({ ring, propertyName, samples, element, state }: InterpolationMapProps) {
  const label = fillTemplate(texts.label, { element: elementDisplayName(element), property: propertyName });
  return (
    <div role="region" aria-label={label} className="relative h-[40dvh] min-h-48 w-full overflow-hidden rounded-lg border bg-muted md:h-[50dvh]">
      <Map className="absolute inset-0" styles={MAP_STYLES} center={PARANA_CENTER} zoom={6}>
        <ResizeMapAfterMount />
        <SurfaceLayer state={state} />
        <PropertyOutline ring={ring} />
        {samples.map((sample) => (
          <SampleMarker key={sample.id} sample={sample} element={element} />
        ))}
      </Map>
    </div>
  );
}
