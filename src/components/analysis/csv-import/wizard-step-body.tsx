import { ptBR } from "@/i18n/pt-BR";
import type { WizardStep } from "./model/wizard-state";
import { ColumnsStep } from "./columns-step";
import { FileStep } from "./file-step";
import { FinishStep } from "./finish-step";
import type { CsvImportWizard } from "./use-csv-import-wizard";
import { useStepFocus } from "./use-step-focus";

type BodyProps = { wizard: CsvImportWizard };

const BODIES: Record<WizardStep, (props: BodyProps) => React.ReactNode> = {
  file: FileStep,
  columns: ColumnsStep,
  finish: FinishStep,
};

export function WizardStepBody({ wizard }: BodyProps) {
  const { step } = wizard.state;
  const Body = BODIES[step];
  const headingRef = useStepFocus(step);
  return (
    <div className="-mx-1 flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
      <h3 ref={headingRef} tabIndex={-1} className="rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {ptBR.csvImport.stepTitles[step]}
      </h3>
      <Body wizard={wizard} />
    </div>
  );
}
