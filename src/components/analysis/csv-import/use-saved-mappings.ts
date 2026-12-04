"use client";

import { followingStorage, useActiveSource } from "@/components/account-data/use-active-source";
import { SAVED_MAPPINGS_STORAGE_KEY } from "./model/saved-mappings-store";
import type { TemplatesView } from "./model/templates-source";
import { templatesSource } from "./templates-source-instance";

const subscribe = followingStorage(templatesSource, SAVED_MAPPINGS_STORAGE_KEY);

/** The server renders "no saved mapping"; the client catches up with the active source. */
const SERVER_VIEW: TemplatesView = { savedMappings: [], availability: "loading", saving: false };

/**
 * Column mappings of the active source (this browser for visitors, the account for registered
 * users), with the actions that change them. Mounted with the import dialog, so each opening
 * reloads the account templates (CA19).
 */
export function useSavedMappings() {
  const view = useActiveSource(templatesSource, subscribe, SERVER_VIEW);
  return { ...view, save: templatesSource.save, remove: templatesSource.remove };
}

export type SavedMappingsState = ReturnType<typeof useSavedMappings>;
