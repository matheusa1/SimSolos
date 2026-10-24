import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ptBR } from "@/i18n/pt-BR";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { ResultsCardHeader } from "./results-card-header";
import { correctionItems, type CorrectionDetailView, type CorrectionItemView } from "./results-view-model";

const texts = ptBR.analysis.results.correction;

export function CorrectionSummary({ result }: { result: AnalysisResult }) {
  const items = correctionItems(result);

  return (
    <Card>
      <ResultsCardHeader id="results-correction-title" title={texts.title} description={texts.description} />
      <CardContent>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {items.map((item) => (
            <CorrectionItem key={item.key} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function CorrectionItem({ item }: { item: CorrectionItemView }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-col gap-0.5">
        <h4 className="text-sm font-semibold">{item.title}</h4>
        <p className="text-sm text-muted-foreground">{item.product}</p>
      </div>
      <dl className="flex flex-col gap-1 text-sm">
        {item.details.map((detail) => (
          <CorrectionDetail key={detail.label} detail={detail} />
        ))}
      </dl>
      <Separator />
      <dl className="mt-auto flex flex-wrap items-baseline justify-between gap-2">
        <dt className="text-sm text-muted-foreground">{texts.doseLabel}</dt>
        <dd className="text-lg font-semibold tabular-nums">{item.dose}</dd>
      </dl>
    </li>
  );
}

function CorrectionDetail({ detail }: { detail: CorrectionDetailView }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-2">
      <dt className="text-muted-foreground">{detail.label}</dt>
      <dd className="text-right tabular-nums">{detail.value}</dd>
    </div>
  );
}
