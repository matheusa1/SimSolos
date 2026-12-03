"use client";

import { MapMarker, MarkerContent, MarkerLabel } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { markerId } from "@/components/analysis/csv-import/plot/model/plot-focus";
import type { PlotApi } from "./plot-api";
import { useMarkerKeys } from "./use-marker-keys";
import { useRemountOnDrag } from "./use-remount-on-drag";

const texts = ptBR.csvImport.samples.plot;

type PlotMarkerProps = {
  id: string;
  name: string;
  lng: number;
  lat: number;
  plot: Pick<PlotApi, "place" | "nudge" | "remove">;
};

function MarkerDot({ id, name, plot }: Pick<PlotMarkerProps, "id" | "name" | "plot">) {
  const handleKeyDown = useMarkerKeys(id, plot);
  return (
    <button
      type="button"
      id={markerId(id)}
      aria-label={fillTemplate(texts.markerLabel, { name })}
      onKeyDown={handleKeyDown}
      className="group flex size-6 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="block size-4 rounded-full border-2 border-background bg-primary shadow-lg" />
    </button>
  );
}

/**
 * Draggable, keyboard-operable point. It is remounted after every drag (new key) so it always shows
 * the draft: a rejected drop snaps back to where the plot was.
 */
export function PlotMarker({ id, name, lng, lat, plot }: PlotMarkerProps) {
  const { drags, onDragEnd } = useRemountOnDrag(id, plot.place);
  return (
    <MapMarker key={drags} longitude={lng} latitude={lat} draggable onDragEnd={onDragEnd}>
      <MarkerContent>
        <MarkerDot id={id} name={name} plot={plot} />
        <MarkerLabel className="max-w-40 truncate rounded bg-background px-2 py-1 text-xs shadow-md">{name}</MarkerLabel>
      </MarkerContent>
    </MapMarker>
  );
}
