"use client";

import { MapMarker, MarkerContent, MarkerPopup } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { Sample } from "../model/sample-types";
import { PointLabel } from "../point-label";
import { popupLines } from "./model/popup-text";
import { useMarkerRootLabel } from "./use-marker-root-label";

const texts = ptBR.interpolation.map;

function MarkerDot({ name }: { name: string }) {
  const labelRoot = useMarkerRootLabel(fillTemplate(texts.markerLabel, { name }));
  return (
    <span ref={labelRoot} className="flex size-6 items-center justify-center rounded-full">
      <span className="block size-4 rounded-full border-2 border-background bg-foreground shadow-lg" />
    </span>
  );
}

type SampleMarkerProps = { sample: Sample; element: string };

/** Fixed (not draggable) marker; Enter/Space or a tap opens the popup with the name and value. */
export function SampleMarker({ sample, element }: SampleMarkerProps) {
  if (!sample.location) return null;
  const lines = popupLines(sample, element);
  return (
    <MapMarker longitude={sample.location.lng} latitude={sample.location.lat}>
      <MarkerContent>
        <MarkerDot name={sample.name} />
        <PointLabel name={sample.name} />
      </MarkerContent>
      <MarkerPopup closeButton className="p-3 text-sm">
        <p className="font-medium">{lines.name}</p>
        <p className="text-muted-foreground">{lines.value}</p>
      </MarkerPopup>
    </MapMarker>
  );
}
