import { Info } from "lucide-react";
import type { FormulaStep } from "@/agronomy/types";
import { renderFormula, renderSubstitution } from "@/agronomy/trace";
import { ptBR } from "@/i18n/pt-BR";
import { formatQuantity, formatValueForTrace, stepLabel } from "@/lib/format";
import { TraceSources } from "./trace-sources";

export function TraceFormulaStep({ step }: { step: FormulaStep }) {
  const label = stepLabel(step.key);
  const symbolic = renderFormula(step);
  const substituted = `${step.result.symbol} = ${renderSubstitution(step, formatValueForTrace)} = ${formatQuantity(step.result.value, step.result.unit)}`;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="font-medium">{label}</p>
      <code className="block font-mono text-xs break-words text-muted-foreground">{symbolic}</code>
      <code className="block font-mono text-xs break-words">{substituted}</code>
      <TraceSources sourceIds={step.sourceIds} />
      <TraceAssumption assumptionKey={step.assumptionKey} />
    </div>
  );
}

function TraceAssumption({ assumptionKey }: { assumptionKey?: string }) {
  if (!assumptionKey) return null;
  const assumptions: Record<string, string> = ptBR.trace.assumptions;
  const text = assumptions[assumptionKey] ?? assumptionKey;

  return (
    <p className="flex items-start gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">
      <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>
        <span className="font-medium text-foreground">{ptBR.trace.assumptionLabel}:</span> {text}
      </span>
    </p>
  );
}
