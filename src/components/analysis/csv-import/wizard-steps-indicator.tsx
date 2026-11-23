import { cn } from "@/lib/utils";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { WizardStep } from "./model/wizard-state";

const texts = ptBR.csvImport;
const STEPS: readonly WizardStep[] = ["file", "columns", "finish"];

export function WizardStepsIndicator({ step }: { step: WizardStep }) {
  const current = STEPS.indexOf(step) + 1;
  return (
    <div role="group" aria-label={texts.stepsLabel} className="flex shrink-0 flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        {fillTemplate(texts.stepCounter, { current, total: STEPS.length })}
      </p>
      <ol className="flex flex-col gap-1 sm:flex-row sm:gap-4">
        {STEPS.map((name) => (
          <StepItem key={name} name={name} active={name === step} />
        ))}
      </ol>
    </div>
  );
}

function StepItem({ name, active }: { name: WizardStep; active: boolean }) {
  const ariaCurrent = active ? "step" : undefined;
  const tone = active ? "font-medium text-foreground" : "text-muted-foreground";
  return (
    <li aria-current={ariaCurrent} className={cn("text-sm", tone)}>
      {texts.steps[name]}
    </li>
  );
}
