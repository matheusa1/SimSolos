"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { listPropertiesAction } from "@/server/properties/actions";
import {
  INITIAL_LINK_STATE,
  applyLoadResult,
  chooseProperty,
  removeLink,
  startLinking,
  stopLinking,
  type LinkState,
  type LinkedProperty,
} from "./model/property-link";
import { focusAfter, type LinkAction } from "./model/property-link-feedback";
import { createLinkLoader } from "./model/property-link-loader";

/** Glue only: the model decides, this hook keeps the state and moves focus once the screen changed. */
export function usePropertyLink() {
  const account = useAccountState();
  const [state, setState] = useState(INITIAL_LINK_STATE);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [loader] = useState(() =>
    createLinkLoader({ list: listPropertiesAction, onResult: (result) => setState((s) => applyLoadResult(s, result)) }),
  );
  useEffect(() => () => loader.cancel(), [loader]);

  /** The control that fired the action may be gone after the update, so focus moves explicitly. */
  const run = (action: LinkAction, update: (current: LinkState) => LinkState) => {
    flushSync(() => setState(update));
    const refs = { heading: headingRef, trigger: triggerRef };
    refs[focusAfter(action)].current?.focus();
  };
  /** Also used to refresh and to retry: every call starts a new load and drops the older one. */
  const open = () => {
    const authenticated = account.status === "registered";
    run("open", (current) => startLinking(current, authenticated));
    void loader.load(authenticated);
  };
  const choose = (property: LinkedProperty) => {
    loader.cancel();
    run("choose", (current) => chooseProperty(current, property));
  };
  const remove = () => run("remove", () => removeLink());
  const close = () => {
    loader.cancel();
    run("cancel", stopLinking);
  };

  const link = { state, accountPending: account.status === "loading", open, choose, remove, close };
  return { link, headingRef, triggerRef };
}

/** The refs travel apart from the link: React's lint rules forbid reading them while rendering. */
export type PropertyLink = ReturnType<typeof usePropertyLink>["link"];
