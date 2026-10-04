import type { CalculationStep } from "@/agronomy/types";
import { TraceClassificationStep } from "./trace-classification-step";
import { TraceFormulaStep } from "./trace-formula-step";
import { TraceNoteStep } from "./trace-note-step";

export type TraceStepListProps = {
  steps: CalculationStep[];
};

export function TraceStepList({ steps }: TraceStepListProps) {
  return (
    <ol className="flex flex-col divide-y divide-border">
      {steps.map((step, index) => (
        <li key={`${step.key}-${index}`} className="py-3 first:pt-0 last:pb-0">
          <TraceStep step={step} />
        </li>
      ))}
    </ol>
  );
}

function TraceStep({ step }: { step: CalculationStep }) {
  if (step.kind === "formula") return <TraceFormulaStep step={step} />;
  if (step.kind === "classification") return <TraceClassificationStep step={step} />;
  return <TraceNoteStep step={step} />;
}
