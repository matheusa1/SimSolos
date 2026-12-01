"use client";

import { followingStorage, useActiveSource } from "@/components/account-data/use-active-source";
import { overridesSource } from "./overrides-source-instance";
import type { OverridesView } from "./overrides-source";
import { OVERRIDES_STORAGE_KEY } from "./store";

const subscribe = followingStorage(overridesSource, OVERRIDES_STORAGE_KEY);

/** The server renders the default table; the client catches up with the active source. */
const SERVER_VIEW: OverridesView = { overrides: {}, availability: "loading", saving: false };

/**
 * Customized interpretation bounds of the active source (this browser for visitors, the account
 * for registered users), with the actions that change them and the preparation of an interpretation.
 */
export function useInterpretationOverrides() {
  const view = useActiveSource(overridesSource, subscribe, SERVER_VIEW);
  return {
    ...view,
    apply: overridesSource.apply,
    restoreAll: overridesSource.restoreAll,
    prepare: overridesSource.prepare,
  };
}

export type InterpretationOverridesState = ReturnType<typeof useInterpretationOverrides>;
