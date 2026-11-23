import { Sigma, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { AverageInfo } from "./model/samples-panel-model";

const texts = ptBR.csvImport.samples.average;

export const UNAVAILABLE_ID = "samples-average-unavailable";

/** "Média ativa" seal, shared by the panel header and the toggle row. */
export function AverageBadge({ decorative = false }: { decorative?: boolean }) {
  return (
    <Badge aria-hidden={decorative || undefined} className="h-6 gap-1 px-2.5 text-sm">
      <Sigma aria-hidden="true" />
      {texts.badge}
    </Badge>
  );
}

function ignoredText(ignored: number): string {
  if (ignored === 1) return texts.ignoredOne;
  return fillTemplate(texts.ignored, { count: ignored });
}

function Ignored({ ignored }: { ignored: number }) {
  if (ignored === 0) return null;
  return <p className="text-sm text-muted-foreground">{ignoredText(ignored)}</p>;
}

function Unavailable() {
  return (
    <p id={UNAVAILABLE_ID} className="flex items-start gap-2 text-sm text-muted-foreground">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {texts.unavailable}
    </p>
  );
}

function Active({ average }: { average: AverageInfo }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <AverageBadge />
      <p className="text-sm font-semibold">{fillTemplate(texts.summary, { used: average.used, total: average.total })}</p>
      <Ignored ignored={average.ignored} />
    </div>
  );
}

/** What the average is doing: counts when on, the reason when it cannot be turned on, nothing when off. */
export function AverageState({ average }: { average: AverageInfo }) {
  if (average.active) return <Active average={average} />;
  if (!average.available) return <Unavailable />;
  return null;
}
