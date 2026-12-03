"use client";

import { useEffect } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";
import { useCsvImportWizard } from "./use-csv-import-wizard";
import { WizardFooter } from "./wizard-footer";
import { WizardStepBody } from "./wizard-step-body";
import { WizardStepsIndicator } from "./wizard-steps-indicator";

const texts = ptBR.csvImport.modal;

type WizardContentProps = {
  registerClose: (close: (() => void) | null) => void;
  onClose: () => void;
  onImport: (samples: Sample[], linked: LinkedProperty | null, fileName: string | null) => void;
};

/** Stateful part of the dialog: header and footer stay put, only the step body scrolls. */
export function WizardContent({ registerClose, onClose, onImport }: WizardContentProps) {
  const wizard = useCsvImportWizard({ onClose, onImport });
  const { close } = wizard;
  useEffect(() => {
    registerClose(close);
    return () => registerClose(null);
  }, [registerClose, close]);

  return (
    <>
      <DialogHeader className="shrink-0">
        <DialogTitle>{texts.title}</DialogTitle>
        <DialogDescription>{texts.description}</DialogDescription>
      </DialogHeader>
      <WizardStepsIndicator step={wizard.state.step} />
      <WizardStepBody wizard={wizard} />
      <WizardFooter wizard={wizard} />
    </>
  );
}
