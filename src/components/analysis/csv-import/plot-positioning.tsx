"use client";

import type { RefObject } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { PlotDraft } from "./model/plot-draft";
import type { PlotTarget } from "./model/plot-positioning";
import { PlotDialogLazy } from "./plot/plot-dialog-lazy";
import { usePlotPositioning } from "./use-plot-positioning";
import type { SamplesView } from "./use-samples-view";

type HostProps = {
  target: PlotTarget;
  open: boolean;
  finalFocusRef: RefObject<HTMLButtonElement | null>;
  onConfirm: (draft: PlotDraft) => void;
  onClose: () => void;
};

/** Mounted only while open: each opening starts from the saved positions and reloads the property. */
function PlotDialogHost({ target, open, ...rest }: HostProps) {
  if (!open) return null;
  return <PlotDialogLazy state={target.state} linked={target.linked} {...rest} />;
}

/** "Posicionar talhões": only for a signed-in user whose sampling is linked to a property (CA01). */
export function PlotPositioning({ samples }: { samples: SamplesView }) {
  const { plot, buttonRef } = usePlotPositioning(samples);
  if (!plot.target) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Button ref={buttonRef} type="button" variant="outline" onClick={plot.openDialog} className="h-10 min-w-0 md:h-8">
        <MapPin aria-hidden="true" />
        {ptBR.csvImport.samples.plot.open}
      </Button>
      <PlotDialogHost target={plot.target} open={plot.open} finalFocusRef={buttonRef} onConfirm={plot.confirm} onClose={plot.close} />
    </div>
  );
}
