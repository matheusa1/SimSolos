import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { WizardStep } from "./model/wizard-state";
import type { CsvImportWizard } from "./use-csv-import-wizard";

const texts = ptBR.csvImport.actions;
const BUTTON = "h-10 md:h-8";

type FooterProps = { wizard: CsvImportWizard };

function CancelButton({ wizard }: FooterProps) {
  return (
    <Button type="button" variant="outline" onClick={wizard.close} className={BUTTON}>
      {texts.cancel}
    </Button>
  );
}

function BackButton({ wizard }: FooterProps) {
  return (
    <Button type="button" variant="outline" onClick={wizard.back} className={BUTTON}>
      {texts.back}
    </Button>
  );
}

function NextButton({ wizard }: FooterProps) {
  return (
    <Button type="button" onClick={wizard.next} disabled={!wizard.canNext} className={BUTTON}>
      {texts.next}
    </Button>
  );
}

function FileFooter({ wizard }: FooterProps) {
  return (
    <DialogFooter>
      <CancelButton wizard={wizard} />
      <NextButton wizard={wizard} />
    </DialogFooter>
  );
}

function ColumnsFooter({ wizard }: FooterProps) {
  return (
    <DialogFooter>
      <CancelButton wizard={wizard} />
      <BackButton wizard={wizard} />
      <NextButton wizard={wizard} />
    </DialogFooter>
  );
}

/** The final step concludes from its own body (it knows whether the mapping was saved). */
function FinishFooter({ wizard }: FooterProps) {
  return (
    <DialogFooter>
      <BackButton wizard={wizard} />
    </DialogFooter>
  );
}

const FOOTERS: Record<WizardStep, (props: FooterProps) => React.ReactNode> = {
  file: FileFooter,
  columns: ColumnsFooter,
  finish: FinishFooter,
};

export function WizardFooter({ wizard }: FooterProps) {
  const Footer = FOOTERS[wizard.state.step];
  return <Footer wizard={wizard} />;
}
