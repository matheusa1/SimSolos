import { AlertTriangle } from "lucide-react";
import type { OutOfTargetItem } from "@/agronomy/classification";
import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { ResultsCardHeader } from "./results-card-header";
import { outOfTargetChips, type OutOfTargetChipView } from "./results-view-model";

const texts = ptBR.analysis.results.outOfTarget;

export function OutOfTargetChips({ items }: { items: OutOfTargetItem[] }) {
  const chips = outOfTargetChips(items);

  return (
    <Card>
      <ResultsCardHeader id="results-out-of-target-title" title={texts.title} description={texts.description} />
      <CardContent>
        <ChipList chips={chips} />
      </CardContent>
    </Card>
  );
}

function ChipList({ chips }: { chips: OutOfTargetChipView[] }) {
  if (chips.length === 0) {
    return <p className="text-sm text-muted-foreground">{texts.empty}</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {chips.map((chip) => (
        <OutOfTargetChip key={chip.key} chip={chip} />
      ))}
    </ul>
  );
}

function OutOfTargetChip({ chip }: { chip: OutOfTargetChipView }) {
  return (
    <li className="flex items-start gap-2 rounded-lg border border-warning p-3">
      <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-medium">{chip.title}</p>
        <p className="text-sm text-muted-foreground">{chip.description}</p>
      </div>
    </li>
  );
}
