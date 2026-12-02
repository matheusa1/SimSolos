"use client";

import { useEffect, useState } from "react";
import { listPropertiesAction } from "@/server/properties/actions";
import { INITIAL_LINK_STATE, applyLoadResult, type LinkedProperty } from "./model/property-link";
import { createLinkLoader } from "./model/property-link-loader";

/** When the link belongs to someone else (the sampling), that owner supplies it and hears about changes. */
export type LinkOwner = { linked: LinkedProperty | null; onChange: (linked: LinkedProperty | null) => void };

/** The link state (the owner's link wins when there is one) and the loader of the property list. */
export function useLinkState(owner?: LinkOwner) {
  const [own, setState] = useState(INITIAL_LINK_STATE);
  const state = owner ? { ...own, linked: owner.linked } : own;
  const [loader] = useState(() =>
    createLinkLoader({ list: listPropertiesAction, onResult: (result) => setState((s) => applyLoadResult(s, result)) }),
  );
  useEffect(() => () => loader.cancel(), [loader]);
  return { state, setState, loader };
}
