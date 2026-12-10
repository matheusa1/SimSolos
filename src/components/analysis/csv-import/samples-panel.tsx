"use client";

import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { AverageBadge } from "./average-state";
import { AverageToggle } from "./average-toggle";
import type { SamplesPanelModel } from "./model/samples-panel-model";
import { InterpolationButton } from "./interpolation/interpolation-button";
import { PlotPositioning } from "./plot-positioning";
import { SampleButtons } from "./sample-buttons";
import { SamplesPropertyLink } from "./samples-property-link";
import { SamplesNavButton } from "./samples-nav-button";
import { SamplingIdentity } from "./sampling-identity";
import type { SamplesView } from "./use-samples-view";

const texts = ptBR.csvImport;

type PanelProps = { model: SamplesPanelModel; samples: SamplesView };

/** The header copy of the badge is decorative: the toggle row carries the same seal for assistive tech. */
function HeaderBadge({ active }: { active: boolean }) {
  if (!active) return null;
  return <AverageBadge decorative />;
}

function SamplesPanelHeader({ model }: { model: SamplesPanelModel }) {
  return (
    <CardHeader className="border-b">
      <div className="flex flex-wrap items-center gap-2">
        <CardTitle>
          <h2>{texts.samples.title}</h2>
        </CardTitle>
        <HeaderBadge active={model.average.active} />
      </div>
      <p
        aria-hidden="true"
        className="min-w-0 text-sm break-words text-muted-foreground"
      >
        {model.announcement}
      </p>
    </CardHeader>
  );
}

function SamplesPanelBody({ model, samples }: PanelProps) {
  return (
    <CardContent className="flex min-w-0 flex-col gap-4">
      <SamplingIdentity samples={samples} />
      <SampleButtons
        options={model.options}
        selectedId={model.selectedId}
        averageActive={model.average.active}
        onSelect={samples.select}
        samples={samples}
      />
      <Separator />
      <AverageToggle average={model.average} onToggle={samples.toggleAverage} />
      <SamplesPropertyLink samples={samples} />
      <PlotPositioning samples={samples} />
      <InterpolationButton samples={samples} />
      <SamplesActions model={model} samples={samples} />
    </CardContent>
  );
}

/** Visual sampling panel above the form; the announcements live in the separate, always-mounted status. */
export function SamplesPanel({
  model,
  samples,
}: {
  model: SamplesPanelModel | null;
  samples: SamplesView;
}) {
  if (!model) return null;
  return (
    <Card
      className={cn(model.average.active && "bg-primary/5 ring-2 ring-primary")}
    >
      <SamplesPanelHeader model={model} />
      <SamplesPanelBody model={model} samples={samples} />
    </Card>
  );
}

function SamplesActions({ model, samples }: PanelProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
      <SamplesNavButton
        enabled={model.canPrevious}
        onClick={samples.selectPrevious}
      >
        <ChevronLeft aria-hidden="true" />
        {texts.samples.previous}
      </SamplesNavButton>
      <SamplesNavButton enabled={model.canNext} onClick={samples.selectNext}>
        {texts.samples.next}
        <ChevronRight aria-hidden="true" />
      </SamplesNavButton>
      <Button
        type="button"
        variant="outline"
        onClick={samples.discard}
        className="h-10 min-w-0 md:ml-auto md:h-8"
      >
        <Trash2 aria-hidden="true" />
        {texts.samples.discard}
      </Button>
    </div>
  );
}
