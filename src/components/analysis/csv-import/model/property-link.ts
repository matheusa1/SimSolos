import type { AccountResult } from "@/server/account/with-account";

/** What an import keeps about its property: only the id and the name shown (the rest is fetched on demand). */
export type LinkedProperty = { id: string; name: string };

export type LinkLoad = "idle" | "loading" | "ok" | "empty" | "failed" | "signIn";

/** What just happened to the link, so it can be announced once. */
export type LinkEvent = "none" | "chosen" | "removed";

export type LinkState = {
  linked: LinkedProperty | null;
  /** The list of properties is open for choosing. */
  choosing: boolean;
  load: LinkLoad;
  options: LinkedProperty[];
  event: LinkEvent;
};

type PropertyListResult = AccountResult<readonly LinkedProperty[]>;

export const INITIAL_LINK_STATE: LinkState = { linked: null, choosing: false, load: "idle", options: [], event: "none" };

/** A visitor is never loaded for: they are invited to sign in instead (CA12). */
export function startLinking(state: LinkState, authenticated: boolean): LinkState {
  return { ...state, choosing: true, load: authenticated ? "loading" : "signIn", options: [], event: "none" };
}

/** The chosen link survives any outcome (CA17). */
export function applyLoadResult(state: LinkState, result: PropertyListResult): LinkState {
  if (result.ok) {
    const options = result.data.map(({ id, name }) => ({ id, name }));
    return { ...state, load: options.length === 0 ? "empty" : "ok", options };
  }
  return { ...state, load: result.reason === "unauthenticated" ? "signIn" : "failed", options: [] };
}

export function chooseProperty(state: LinkState, property: LinkedProperty): LinkState {
  const linked = { id: property.id, name: property.name };
  return { linked, choosing: false, load: "idle", options: [], event: "chosen" };
}

export function removeLink(): LinkState {
  return { linked: null, choosing: false, load: "idle", options: [], event: "removed" };
}

/** Closes the list without touching the link. */
export function stopLinking(state: LinkState): LinkState {
  return { ...state, choosing: false, load: "idle", options: [], event: "none" };
}

export type SectionMode = "unlinked" | "linked" | "choosing";

export function sectionMode(state: LinkState): SectionMode {
  if (state.choosing) return "choosing";
  return state.linked ? "linked" : "unlinked";
}

export function isSelected(linked: LinkedProperty | null, option: LinkedProperty): boolean {
  return linked?.id === option.id;
}
