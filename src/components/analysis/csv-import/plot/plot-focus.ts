import { markerId, trayItemId } from "./model/plot-focus";

export const focusTrayItem = (id: string) => document.getElementById(trayItemId(id))?.focus();

/** Waits a frame so a remounted marker is back in the DOM before taking focus. */
export const focusMarkerSoon = (id: string) => requestAnimationFrame(() => document.getElementById(markerId(id))?.focus());

export const isMarkerFocused = (id: string): boolean => document.activeElement?.id === markerId(id);
