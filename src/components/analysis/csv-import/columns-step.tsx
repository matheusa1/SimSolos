import { useRef } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { ColumnRow } from "./column-row";
import { ColumnWarnings } from "./column-warnings";
import { MAPPING_ELEMENTS } from "./model/mapping-types";
import { SavedMappingsList } from "./saved-mappings-list";
import type { CsvImportWizard } from "./use-csv-import-wizard";
import { useSavedMappingsSection } from "./use-saved-mappings-section";

const texts = ptBR.csvImport.columns;

function SavedMappingsSection({ wizard }: { wizard: CsvImportWizard }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const section = useSavedMappingsSection(wizard, titleRef);
  return (
    <section aria-labelledby="csv-saved-mappings" className="flex flex-col gap-2">
      <h4
        id="csv-saved-mappings"
        ref={titleRef}
        tabIndex={-1}
        className="rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {texts.savedMappings.title}
      </h4>
      <p role="status" className="text-sm text-muted-foreground">
        {section.announcement}
      </p>
      <SavedMappingsList
        mappings={wizard.saved.savedMappings}
        onApply={wizard.applySaved}
        onRemove={section.remove}
      />
    </section>
  );
}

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
