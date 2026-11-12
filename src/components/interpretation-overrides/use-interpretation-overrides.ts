"use client";

import { useSyncExternalStore } from "react";
import type { InterpretationOverrides } from "@/reference-data";
import { OVERRIDES_STORAGE_KEY, createOverridesStore, type StorageLike } from "./store";

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

const store = createOverridesStore(browserStorage);

/** The server never sees browser storage: it renders the default table and the client catches up. */
const SERVER_SNAPSHOT: InterpretationOverrides = {};
const serverSnapshot = () => SERVER_SNAPSHOT;

/** Also follows changes made in another tab. */
function subscribe(listener: () => void): () => void {
  const unsubscribe = store.subscribe(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === OVERRIDES_STORAGE_KEY) store.reload();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

/** Customized interpretation bounds saved in this browser, with the actions that change them. */
export function useInterpretationOverrides() {
  const overrides = useSyncExternalStore(subscribe, store.getSnapshot, serverSnapshot);
  return {
    overrides,
    saveRule: store.saveRule,
    restoreRule: store.restoreRule,
    restoreAll: store.restoreAll,
  };
}

export type InterpretationOverridesState = ReturnType<typeof useInterpretationOverrides>;
