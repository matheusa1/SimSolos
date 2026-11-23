"use client";

import { useSyncExternalStore } from "react";
import { SAVED_MAPPINGS_STORAGE_KEY, createSavedMappingsStore, type StorageLike } from "./model/saved-mappings-store";
import type { SavedMapping } from "./model/saved-mappings";

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

const store = createSavedMappingsStore(browserStorage);

/** The server never sees browser storage: it renders "no saved mapping" and the client catches up. */
const SERVER_SNAPSHOT: readonly SavedMapping[] = [];
const serverSnapshot = () => SERVER_SNAPSHOT;

/** Also follows changes made in another tab. */
function subscribe(listener: () => void): () => void {
  const unsubscribe = store.subscribe(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SAVED_MAPPINGS_STORAGE_KEY) store.reload();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

/** Column mappings saved in this browser, with the actions that change them. */
export function useSavedMappings() {
  const savedMappings = useSyncExternalStore(subscribe, store.getSnapshot, serverSnapshot);
  return { savedMappings, save: store.save, remove: store.remove };
}

export type SavedMappingsState = ReturnType<typeof useSavedMappings>;
