"use client";

import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import type { SamplesPanelModel } from "./model/samples-panel-model";
import { SampleSelect } from "./sample-select";
import { SamplesNavButton } from "./samples-nav-button";
import type { SamplesView } from "./use-samples-view";

const texts = ptBR.csvImport;

/** Visual sampling panel above the form; the announcements live in the separate, always-mounted status. */
export function SamplesPanel({ model, samples }: { model: SamplesPanelModel | null; samples: SamplesView }) {
  if (!model) return null;

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          <h2>{texts.samples.title}</h2>
        </CardTitle>
        <p aria-hidden="true" className="min-w-0 text-sm break-words text-muted-foreground">
          {model.announcement}
        </p>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-4">
        <SampleSelect options={model.options} value={model.selectedId} onChange={samples.select} />
        <SamplesActions model={model} samples={samples} />
      </CardContent>
    </Card>
  );
}

function SamplesActions({ model, samples }: { model: SamplesPanelModel; samples: SamplesView }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
      <SamplesNavButton enabled={model.canPrevious} onClick={samples.selectPrevious}>
        <ChevronLeft aria-hidden="true" />
        {texts.samples.previous}
      </SamplesNavButton>
      <SamplesNavButton enabled={model.canNext} onClick={samples.selectNext}>
        {texts.samples.next}
        <ChevronRight aria-hidden="true" />
      </SamplesNavButton>
      <Button type="button" variant="outline" onClick={samples.discard} className="h-10 min-w-0 md:ml-auto md:h-8">
        <Trash2 aria-hidden="true" />
        {texts.samples.discard}
      </Button>
    </div>
  );
}
