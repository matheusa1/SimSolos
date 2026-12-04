"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";
import { importOffer } from "./import-offer-instance";
import { HIDDEN_OFFER } from "./model/import-offer";

/** Glue only: the session is read in the browser, so no page becomes dynamic because of the offer (CA23). */
export function useImportOffer() {
  const session = authClient.useSession();
  const sync = useCallback(() => importOffer.setSession(session), [session]);
  useEffect(() => sync(), [sync]);
  const view = useSyncExternalStore(importOffer.subscribe, importOffer.getSnapshot, () => HIDDEN_OFFER);
  return { ...view, accept: importOffer.accept, decline: importOffer.decline, dismiss: importOffer.dismiss };
}
