import { useRef, type Ref } from "react";
import { AvailabilityStatus } from "@/components/account-data/availability-status";
import { ptBR } from "@/i18n/pt-BR";
import { SavedMappingsList } from "./saved-mappings-list";
import type { CsvImportWizard } from "./use-csv-import-wizard";
import { useSavedMappingsSection } from "./use-saved-mappings-section";

const texts = ptBR.csvImport.columns.savedMappings;

export function SavedMappingsSection({ wizard }: { wizard: CsvImportWizard }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const section = useSavedMappingsSection(wizard, titleRef);
  return (
    <section aria-labelledby="csv-saved-mappings" className="flex flex-col gap-2">
      <SectionTitle ref={titleRef} />
      <p role="status" className="text-sm text-muted-foreground">
        {section.announcement}
      </p>
      <AvailabilityStatus notice={section.availabilityNotice} />
      <SavedMappings wizard={wizard} section={section} />
    </section>
  );
}

/** Focusable from code only: it receives focus after a removal. */
function SectionTitle({ ref }: { ref: Ref<HTMLHeadingElement> }) {
  return (
    <h4
      id="csv-saved-mappings"
      ref={ref}
      tabIndex={-1}
      className="rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {texts.title}
    </h4>
  );
}

type SavedMappingsProps = { wizard: CsvImportWizard; section: ReturnType<typeof useSavedMappingsSection> };

/** No list while loading or unavailable: an empty one would read as "no saved template" (CA23). */
function SavedMappings({ wizard, section }: SavedMappingsProps) {
  if (!section.showsList) return null;
  return (
    <SavedMappingsList
      mappings={wizard.saved.savedMappings}
      onApply={wizard.applySaved}
      onRemove={section.remove}
      isSaving={section.isSaving}
    />
  );
}
