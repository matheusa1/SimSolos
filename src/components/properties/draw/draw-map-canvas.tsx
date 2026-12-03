"use client";

import type { RefObject } from "react";
import { ResizeMapAfterMount } from "@/components/map/resize-map-after-mount";
import { Map, type MapRef } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import type { DrawState } from "../model/draw-state";
import type { Position } from "../model/geo-types";
import { DraftLayer } from "./draft-layer";
import { VertexCapture } from "./vertex-capture";

const texts = ptBR.properties.map;
const OPEN_FREE_MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";
const MAP_STYLES = { light: OPEN_FREE_MAP_STYLE, dark: OPEN_FREE_MAP_STYLE };
const PARANA_CENTER: [number, number] = [-51.5, -24.5];
const INITIAL_ZOOM = 6;

/**
 * MapLibre UI strings in pt-BR. The canvas is focusable (tabindex=0) and
 * keyboard-driven by MapLibre itself; "Map.Title" becomes its aria-label.
 */
const MAP_LOCALE = {
  "Map.Title": texts.canvasLabel,
  "CooperativeGesturesHandler.WindowsHelpText": texts.gestures.windows,
  "CooperativeGesturesHandler.MacHelpText": texts.gestures.mac,
  "CooperativeGesturesHandler.MobileHelpText": texts.gestures.mobile,
};

interface DrawMapCanvasProps {
  mapRef: RefObject<MapRef | null>;
  state: DrawState;
  describedBy: string;
  captureEnabled: boolean;
  onVertex: (vertex: Position) => void;
}

/**
 * Labelled map region showing the draft and capturing clicks/taps as vertices.
 * Cooperative gestures: one finger scrolls the page, two fingers pan/zoom, a tap still adds a vertex.
 */
export function DrawMapCanvas({ mapRef, state, describedBy, captureEnabled, onVertex }: DrawMapCanvasProps) {
  return (
    <div
      role="region"
      aria-label={texts.regionLabel}
      aria-describedby={describedBy}
      className="relative h-[min(60dvh,28rem)] min-h-48 w-full overflow-hidden rounded-lg border bg-muted sm:min-h-72 [&_canvas:focus-visible]:outline-2 [&_canvas:focus-visible]:-outline-offset-2 [&_canvas:focus-visible]:outline-ring"
    >
      <Map
        ref={mapRef}
        className="absolute inset-0"
        styles={MAP_STYLES}
        center={PARANA_CENTER}
        zoom={INITIAL_ZOOM}
        cooperativeGestures
        locale={MAP_LOCALE}
      >
        <ResizeMapAfterMount />
        <DraftLayer state={state} />
        <VertexCapture enabled={captureEnabled} onVertex={onVertex} />
      </Map>
    </div>
  );
}
