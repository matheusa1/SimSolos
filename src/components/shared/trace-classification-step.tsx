import type { ClassificationStep, Interval, Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { formatInterval, formatQuantity } from "@/lib/format";
import { ClassBadge } from "./class-badge";
import { TraceSources } from "./trace-sources";

function lookup(dictionary: Record<string, string>, key: string | undefined): string | null {
  if (key === undefined) return null;
  return dictionary[key] ?? key;
}

export function TraceClassificationStep({ step }: { step: ClassificationStep }) {
  const attributeLabel = lookup(ptBR.common.attributes, step.attribute);
  const value = formatQuantity(step.value, step.unit);
  const methodLabel = lookup(ptBR.common.methods, step.conditions.method);
  const clayBandLabel = lookup(ptBR.common.classes, step.conditions.clayBand);

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="font-medium">
        {ptBR.trace.classificationStep} — {attributeLabel}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs">{value}</span>
        <ClassBadge classKey={step.classKey} status={step.status} />
      </div>
      <TraceInterval interval={step.interval} unit={step.unit} />
      <TraceDetail label={ptBR.trace.methodLabel} text={methodLabel} />
      <TraceDetail label={ptBR.trace.clayBandLabel} text={clayBandLabel} />
      <TraceRule ruleId={step.ruleId} />
      <TraceSources sourceIds={step.sourceIds} />
    </div>
  );
}

function TraceInterval({ interval, unit }: { interval: Interval | null; unit: Unit }) {
  if (interval === null) return null;
  return <TraceDetail label={ptBR.trace.intervalLabel} text={formatInterval(interval, unit)} />;
}

function TraceRule({ ruleId }: { ruleId: string | null }) {
  if (ruleId === null) return <p className="text-xs font-medium text-muted-foreground">{ptBR.trace.noRule}</p>;
  return <TraceDetail label={ptBR.trace.ruleLabel} text={ruleId} mono />;
}

function TraceDetail({ label, text, mono }: { label: string; text: string | null; mono?: boolean }) {
  if (text === null) return null;
  const textClassName = mono ? "font-mono break-all" : undefined;

  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-medium">{label}</span> <span className={textClassName}>{text}</span>
    </p>
  );
}
