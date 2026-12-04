"use client";

import { useMemo } from "react";
import { MapGeoJSON, MapMarker, MarkerContent } from "@/components/ui/map";
import { draftGeoJson } from "../model/draft-geojson";
import type { DrawState } from "../model/draw-state";
import { vertexKeys } from "../model/vertex-keys";

// MapLibre paint cannot read CSS variables; these mirror the primary token.
const DRAFT_FILL = { "fill-color": "#2563eb", "fill-opacity": 0.2 };
const DRAFT_LINE = { "line-color": "#2563eb", "line-width": 2 };

interface DraftLayerProps {
  state: DrawState;
}

/** Renders the draft straight from DrawState: outline/polygon plus one dot per vertex. */
export function DraftLayer({ state }: DraftLayerProps) {
  const data = useMemo(() => draftGeoJson(state), [state]);
  const keys = useMemo(() => vertexKeys(state.vertices), [state.vertices]);
  return (
    <>
      <MapGeoJSON id="property-draft" data={data} fillPaint={DRAFT_FILL} linePaint={DRAFT_LINE} />
      {state.vertices.map((vertex, index) => (
        <MapMarker key={keys[index]} longitude={vertex[0]} latitude={vertex[1]}>
          <MarkerContent>
            <span aria-hidden="true" className="block size-3 rounded-full border-2 border-white bg-primary shadow" />
          </MarkerContent>
        </MapMarker>
      ))}
    </>
  );
}
