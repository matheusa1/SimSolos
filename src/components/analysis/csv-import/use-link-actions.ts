"use client";

import { chooseProperty, removeLink, startLinking, stopLinking, type LinkedProperty, type LinkState } from "./model/property-link";
import type { LinkAction } from "./model/property-link-feedback";
import type { createLinkLoader } from "./model/property-link-loader";
import type { LinkOwner } from "./use-link-state";

type Deps = {
  owner?: LinkOwner;
  authenticated: boolean;
  loader: ReturnType<typeof createLinkLoader>;
  run: (action: LinkAction, update: (current: LinkState) => LinkState) => void;
};

/** What the user can do with the link; the owner, when there is one, hears about each change first. */
export function useLinkActions({ owner, authenticated, loader, run }: Deps) {
  /** Also used to refresh and to retry: every call starts a new load and drops the older one. */
  const open = () => {
    run("open", (current) => startLinking(current, authenticated));
    void loader.load(authenticated);
  };
  const choose = (property: LinkedProperty) => {
    loader.cancel();
    owner?.onChange({ id: property.id, name: property.name });
    run("choose", (current) => chooseProperty(current, property));
  };
  const remove = () => {
    owner?.onChange(null);
    run("remove", () => removeLink());
  };
  const close = () => {
    loader.cancel();
    run("cancel", stopLinking);
  };
  return { open, choose, remove, close };
}
