import { ptBR } from "@/i18n/pt-BR";
import { ColumnRow } from "./column-row";
import { ColumnWarnings } from "./column-warnings";
import { MAPPING_ELEMENTS } from "./model/mapping-types";
import { SavedMappingsSection } from "./saved-mappings-section";
import type { CsvImportWizard } from "./use-csv-import-wizard";

const texts = ptBR.csvImport.columns;

export function ColumnsStep({ wizard }: { wizard: CsvImportWizard }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{texts.description}</p>
      <SavedMappingsSection wizard={wizard} />
      <ColumnWarnings state={wizard.state} canNext={wizard.canNext} />
      <ul className="flex flex-col gap-2">
        {MAPPING_ELEMENTS.map((element) => (
          <ColumnRow key={element} wizard={wizard} element={element} />
        ))}
      </ul>
    </div>
  );
}
