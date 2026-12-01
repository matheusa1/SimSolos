"use client";

import { useEffect, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";
import type { SourceSession } from "./model/data-source";

/** A store over this browser or the account, whichever the session says is active. */
export type ActiveSourceStore<View> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => View;
  setSession: (session: SourceSession) => void;
  refresh: () => void;
  reloadBrowser: () => void;
};

/** Also follows changes made to this browser's data in another tab. */
export function followingStorage<View>(store: ActiveSourceStore<View>, storageKey: string) {
  return (listener: () => void) => {
    const unsubscribe = store.subscribe(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey) store.reloadBrowser();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  };
}

/**
 * Glue only: hands the session to the store and reloads the account data when the screen (or
 * dialog) mounts, to see changes made on another device (CA19, CA20). The server never sees the
 * session or the browser storage here, so it renders `serverView`.
 */
export function useActiveSource<View>(store: ActiveSourceStore<View>, subscribe: (listener: () => void) => () => void, serverView: View): View {
  const session = authClient.useSession();
  useEffect(() => store.setSession(session), [store, session]);
  useEffect(() => store.refresh(), [store]);
  return useSyncExternalStore(subscribe, store.getSnapshot, () => serverView);
}
