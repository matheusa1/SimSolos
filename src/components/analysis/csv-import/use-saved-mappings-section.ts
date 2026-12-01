"use client";

import { useState, type RefObject } from "react";
import { removalUpdate, savedSectionState } from "./model/saved-section-model";
import type { CsvImportWizard } from "./use-csv-import-wizard";

/**
 * Glue for the saved list: a removal is announced and, when the item is gone, focus moves to the
 * section title (its button no longer exists); a failure keeps the item and announces why (CA23).
 */
export function useSavedMappingsSection(wizard: CsvImportWizard, titleRef: RefObject<HTMLHeadingElement | null>) {
  const [announcement, setAnnouncement] = useState("");

  const removeSaved = async (name: string) => {
    setAnnouncement("");
    const update = removalUpdate(await wizard.saved.remove(name), name);
    if (update === null) return;
    setAnnouncement(update.announcement);
    if (update.focusTitle) titleRef.current?.focus();
  };

  const { showsList, notice } = savedSectionState(wizard.saved.availability);
  return { announcement, remove: (name: string) => void removeSaved(name), isSaving: wizard.saved.saving, showsList, availabilityNotice: notice };
}
