"use client";

import { useRef, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MapRef } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { PlotDraft } from "@/components/analysis/csv-import/model/plot-draft";
import type { LinkedProperty } from "@/components/analysis/csv-import/model/property-link";
import type { SamplesState } from "@/components/analysis/csv-import/model/samples-state";
import type { PlotApi } from "./plot-api";
import { PlotBody } from "./plot-body";
import { usePlotDialog } from "./use-plot-dialog";

const texts = ptBR.csvImport.samples.plot;

function PlotFooter({ plot }: { plot: PlotApi }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={plot.cancel} className="h-10 md:h-8">
        {texts.cancel}
      </Button>
      <Button type="button" disabled={plot.session.geometry !== "ok"} onClick={plot.confirm} className="h-10 md:h-8">
        {texts.confirm}
      </Button>
    </DialogFooter>
  );
}

/** Without an eligible sample there is nothing to drag. */
function descriptionOf(plot: PlotApi, property: string): string {
  if (plot.tray.length === 0) return texts.noneEligible;
  return fillTemplate(texts.description, { property });
}

type PlotDialogProps = {
  state: SamplesState;
  linked: LinkedProperty;
  onConfirm: (draft: PlotDraft) => void;
  onClose: () => void;
  finalFocusRef?: RefObject<HTMLButtonElement | null>;
};

/** Render only while open: every opening reloads the property and starts from the saved positions. */
export function PlotDialog({ state, linked, onConfirm, onClose, finalFocusRef }: PlotDialogProps) {
  const plot = usePlotDialog({ state, linked, onConfirm, onClose });
  const mapRef = useRef<MapRef | null>(null);
  const handleOpenChange = (next: boolean) => {
    if (!next) plot.cancel();
  };
  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent finalFocus={finalFocusRef} className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription className="break-words">{descriptionOf(plot, linked.name)}</DialogDescription>
        </DialogHeader>
        <PlotBody propertyName={linked.name} plot={plot} mapRef={mapRef} />
        <PlotFooter plot={plot} />
      </DialogContent>
    </Dialog>
  );
}
