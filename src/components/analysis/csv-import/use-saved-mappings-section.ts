"use client";

import { useState, type RefObject } from "react";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { CsvImportWizard } from "./use-csv-import-wizard";

/** Removal keeps focus on the section title (the deleted item's button is gone) and announces it. */
export function useSavedMappingsSection(wizard: CsvImportWizard, titleRef: RefObject<HTMLHeadingElement | null>) {
  const [announcement, setAnnouncement] = useState("");

  const remove = (name: string) => {
    wizard.saved.remove(name);
    setAnnouncement(fillTemplate(ptBR.csvImport.columns.savedMappings.removed, { name }));
    titleRef.current?.focus();
  };

  return { announcement, remove };
}
