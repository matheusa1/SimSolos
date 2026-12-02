"use client";

import { createContext, useContext } from "react";

export type HistoryDrawerControls = {
  /** Opens the drawer and loads page 1; call it from a handler, never from an effect. */
  openHistory: () => void;
  closeHistory: () => void;
};

export const HistoryDrawerContext = createContext<HistoryDrawerControls | null>(null);

export function useHistoryDrawer(): HistoryDrawerControls {
  const controls = useContext(HistoryDrawerContext);
  if (!controls) throw new Error("useHistoryDrawer must be used within a HistoryDrawerProvider.");
  return controls;
}

/** For links that may live outside the drawer: null when there is no provider. */
export function useCloseHistory(): (() => void) | null {
  return useContext(HistoryDrawerContext)?.closeHistory ?? null;
}
