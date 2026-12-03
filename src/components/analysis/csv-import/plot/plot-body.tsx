"use client";

import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { MapRef } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { PlotApi } from "./plot-api";
import { placedCount } from "@/components/analysis/csv-import/plot/model/plot-session";
import { PlotMap } from "./plot-map";
import { PlotTray } from "./plot-tray";

const texts = ptBR.csvImport.samples.plot;

type PlotBodyProps = { propertyName: string; plot: PlotApi; mapRef: RefObject<MapRef | null> };

function Progress({ plot }: { plot: PlotApi }) {
  const placed = placedCount(plot.session);
  return <p className="text-sm font-medium">{fillTemplate(texts.progress, { placed, total: plot.tray.length })}</p>;
}

function Warning({ show }: { show: boolean }) {
  if (!show) return null;
  return <p className="text-sm font-medium text-destructive">{texts.outside}</p>;
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p role="alert" className="text-sm text-destructive">{texts.loadFailed}</p>
      <Button type="button" variant="outline" onClick={onRetry} className="h-10 md:h-8">
        {texts.retry}
      </Button>
    </div>
  );
}

function Geometry({ propertyName, plot, mapRef }: PlotBodyProps) {
  const { geometry } = plot.session;
  if (geometry === "loading") return <p role="status" className="text-sm text-muted-foreground">{texts.loading}</p>;
  if (geometry === "failed") return <LoadFailed onRetry={plot.retry} />;
  return (
    <>
      <PlotMap propertyName={propertyName} plot={plot} mapRef={mapRef} />
      <PlotTray plot={plot} mapRef={mapRef} />
      <Progress plot={plot} />
    </>
  );
}

/** Geometry states, the live status region and the outside-the-property warning. */
export function PlotBody(props: PlotBodyProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
      <Geometry {...props} />
      <Warning show={props.plot.session.warning} />
      <p key={props.plot.session.revision} role="status" aria-live="polite" className="sr-only">
        {props.plot.session.status}
      </p>
    </div>
  );
}
