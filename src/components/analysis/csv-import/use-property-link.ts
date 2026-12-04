"use client";

import { useAccountState } from "@/components/auth/session/use-account-state";
import { useLinkActions } from "./use-link-actions";
import { useLinkFocus } from "./use-link-focus";
import { useLinkState, type LinkOwner } from "./use-link-state";

export type { LinkOwner };

/** Glue only: the model decides, this hook keeps the state and moves focus once the screen changed. */
export function usePropertyLink(owner?: LinkOwner) {
  const account = useAccountState();
  const { state, setState, loader } = useLinkState(owner);
  const { run, headingRef, triggerRef } = useLinkFocus(setState);
  const authenticated = account.status === "registered";
  const actions = useLinkActions({ owner, authenticated, loader, run });
  const link = { state, authenticated, accountPending: account.status === "loading", ...actions };
  return { link, headingRef, triggerRef };
}

/** The refs travel apart from the link: React's lint rules forbid reading them while rendering. */
export type PropertyLink = ReturnType<typeof usePropertyLink>["link"];
