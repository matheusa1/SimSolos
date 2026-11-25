import { ClipboardList } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";
import type { GypsumCriteriaModel } from "./simulation-results-model";

const texts = ptBR.simulations.gypsumCriteria;

export function GypsumCriteriaSummary({ criteria }: { criteria: GypsumCriteriaModel | null }) {
  if (criteria === null) return null;

  return (
    <Alert role="note">
      <ClipboardList aria-hidden="true" />
      <AlertTitle>{texts.title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-1">
        <CalciumSaturationLine text={criteria.calciumSaturation} />
        <p>{criteria.status}</p>
        <TriggerList triggers={criteria.triggers} />
      </AlertDescription>
    </Alert>
  );
}

function CalciumSaturationLine({ text }: { text?: string }) {
  if (!text) return null;

  return <p>{text}</p>;
}

function TriggerList({ triggers }: { triggers: string[] }) {
  if (triggers.length === 0) return null;

  return (
    <div className="flex flex-col gap-0.5">
      <p className="font-medium">{texts.triggersLabel}</p>
      <ul className="list-disc pl-5">
        {triggers.map((trigger) => (
          <li key={trigger}>{trigger}</li>
        ))}
      </ul>
    </div>
  );
}
