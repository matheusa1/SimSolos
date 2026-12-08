"use client";

import type { DragEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { MapRef } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { centerPlacement, trayItemId } from "@/components/analysis/csv-import/plot/model/plot-focus";
import { centerPoint } from "@/components/analysis/csv-import/plot/model/plot-map-geo";
import type { PlotApi } from "./plot-api";
import { focusTrayItem } from "./plot-focus";

const texts = ptBR.csvImport.samples.plot;

type Item = PlotApi["tray"][number];

const BUTTON_VARIANT = { true: "secondary", false: "outline" } as const;
const BUTTON_RING = { true: "ring-2 ring-primary", false: "" } as const;
const BADGE_TEXT = { true: texts.placed, false: texts.pending } as const;

function PlacedBadge({ placed }: { placed: boolean }) {
  return <span className="shrink-0 text-xs text-muted-foreground">{BADGE_TEXT[`${placed}`]}</span>;
}

type TrayItemProps = { item: Item; selected: boolean; plot: PlotApi };

function TrayItemButton({ item, selected, plot }: TrayItemProps) {
  const handleDragStart = (event: DragEvent) => event.dataTransfer.setData("text/plain", item.id);
  return (
    <Button
      id={trayItemId(item.id)}
      type="button"
      title={item.name}
      variant={BUTTON_VARIANT[`${selected}`]}
      aria-pressed={selected}
      draggable
      onDragStart={handleDragStart}
      onClick={() => plot.select(item.id)}
      className={`h-10 min-w-0 flex-1 basis-full shrink justify-between gap-2 sm:basis-0 md:h-8 ${BUTTON_RING[`${selected}`]}`}
    >
      <span className="min-w-0 truncate">{item.name}</span>
      <PlacedBadge placed={item.placed} />
    </Button>
  );
}

function RemoveButton({ item, plot }: { item: Item; plot: PlotApi }) {
  if (!item.placed) return null;
  const handleClick = () => {
    plot.remove(item.id);
    focusTrayItem(item.id);
  };
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={fillTemplate(texts.removeOf, { name: item.name })}
      onClick={handleClick}
      className="h-10 shrink-0 md:h-8"
    >
      {texts.remove}
    </Button>
  );
}

function TrayItem(props: TrayItemProps) {
  return (
    <li className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
      <TrayItemButton {...props} />
      <RemoveButton item={props.item} plot={props.plot} />
    </li>
  );
}

type PlotTrayProps = { plot: PlotApi; mapRef: RefObject<MapRef | null> };

function CenterButton({ plot, mapRef }: PlotTrayProps) {
  const { selectedId } = plot.session;
  const placeAtCenter = () => {
    const target = centerPlacement(selectedId, centerPoint(mapRef.current));
    if (target) plot.place(target.id, target.point);
  };
  return (
    <Button type="button" variant="outline" disabled={!selectedId} onClick={placeAtCenter} className="h-10 md:h-8">
      {texts.placeAtCenter}
    </Button>
  );
}

/** Scrollable list of the sampling's plots plus the touch/keyboard alternative to dragging. */
export function PlotTray({ plot, mapRef }: PlotTrayProps) {
  const { selectedId } = plot.session;
  // The dialog description already says why.
  if (plot.tray.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">{texts.trayHint}</p>
      <ul aria-label={texts.trayLabel} className="flex max-h-[25dvh] min-h-24 flex-col gap-2 overflow-y-auto overscroll-contain">
        {plot.tray.map((item) => (
          <TrayItem key={item.id} item={item} selected={item.id === selectedId} plot={plot} />
        ))}
      </ul>
      <CenterButton plot={plot} mapRef={mapRef} />
    </div>
  );
}
