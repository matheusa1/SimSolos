"use client";

import type { MapPoint } from "@/components/map/map-point";
import { ResizeMapAfterMount } from "@/components/map/resize-map-after-mount";
import { Map } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { CoordinatePointMarker } from "./coordinate-point-marker";
import { PropertyLayers } from "./property-layers";
import { PropertyPopupCard } from "./property-popup-card";
import { useFlyToPoint, useFlyToSelected, useFrameProperties } from "./use-map-camera";
import type { PropertySelection } from "./use-property-selection";

const OPEN_FREE_MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";
const MAP_STYLES = { light: OPEN_FREE_MAP_STYLE, dark: OPEN_FREE_MAP_STYLE };
const PARANA_CENTER: [number, number] = [-51.5, -24.5];

const gestures = ptBR.properties.map.gestures;
// MapLibre UI strings in pt-BR, as in the drawing map; "Map.Title" is the canvas aria-label.
const MAP_LOCALE = {
  "Map.Title": ptBR.properties.map.canvasLabel,
  "CooperativeGesturesHandler.WindowsHelpText": gestures.windows,
  "CooperativeGesturesHandler.MacHelpText": gestures.mac,
  "CooperativeGesturesHandler.MobileHelpText": gestures.mobile,
};

export type PropertiesMapProps = { items: PropertyMapItem[]; selection: PropertySelection; point: MapPoint | null };

function MapContents({ items, selection, point }: PropertiesMapProps) {
  useFrameProperties(items);
  useFlyToSelected(selection.selected, selection.visit);
  useFlyToPoint(point);
  return (
    <>
      <ResizeMapAfterMount />
      <PropertyLayers items={items} selection={selection.selection} onSelect={selection.select} />
      <SelectedPopup selection={selection} />
      <CoordinatePointMarker point={point} />
    </>
  );
}

function SelectedPopup({ selection }: { selection: PropertySelection }) {
  const { selected, close } = selection;
  if (!selected) return null;
  return <PropertyPopupCard key={selected.id} item={selected} onClose={close} />;
}

/** The single map of the screen: outlines, popup and coordinates point. */
export function PropertiesMap(props: PropertiesMapProps) {
  return (
    <div role="region" aria-label={ptBR.propertiesMap.mapLabel} className="relative h-[min(24rem,60svh)] w-full overflow-hidden rounded-lg border bg-muted lg:h-[36rem] [&_canvas:focus-visible]:outline-2 [&_canvas:focus-visible]:-outline-offset-2 [&_canvas:focus-visible]:outline-ring">
      <Map className="absolute inset-0" styles={MAP_STYLES} center={PARANA_CENTER} zoom={6} cooperativeGestures locale={MAP_LOCALE}>
        <MapContents {...props} />
      </Map>
    </div>
  );
}
