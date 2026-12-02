import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { importSummary } from "./model/wizard-state-derived";
import { PropertyLinkSection } from "./property-link-section";
import { SaveMappingForm } from "./save-mapping-form";
import type { CsvImportWizard } from "./use-csv-import-wizard";
import { useAnnouncement } from "./use-announcement";
import { useSaveMappingForm, type SaveStatus } from "./use-save-mapping-form";

const texts = ptBR.csvImport;

function importedText(total: number): string {
  if (total === 1) return texts.finish.importedOne;
  return fillTemplate(texts.finish.importedMany, { count: total });
}

function ConcludeButton({ status, onClick }: { status: SaveStatus; onClick: () => void }) {
  const label = status === "saved" ? texts.actions.finish : texts.finish.concludeWithoutSaving;
  return (
    <Button type="button" onClick={onClick} className="h-10 md:h-8 md:self-end">
      {label}
    </Button>
  );
}

/** The status container is mounted empty and filled right after, so the summary is announced. */
function SummaryAlert({ wizard }: { wizard: CsvImportWizard }) {
  const { total, pending } = importSummary(wizard.state);
  const announced = useAnnouncement(`${importedText(total)}. ${fillTemplate(texts.finish.pending, { pending })}`);
  return <Alert role="status">{announced}</Alert>;
}

export function FinishStep({ wizard }: { wizard: CsvImportWizard }) {
  const { nameRef, ...form } = useSaveMappingForm(wizard);
  return (
    <div className="flex flex-col gap-4">
      <SummaryAlert wizard={wizard} />
      <PropertyLinkSection {...wizard.propertyLink} />
      <SaveMappingForm form={form} nameRef={nameRef} />
      <ConcludeButton status={form.status} onClick={wizard.close} />
    </div>
  );
}
