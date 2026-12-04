import type { NudgeDirection } from "./plot-geometry-types";

export type MarkerKeyAction = { type: "nudge"; direction: NudgeDirection } | { type: "remove" };

const ARROWS: Record<string, NudgeDirection> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/** Maps a key pressed on a focused marker to what it does; null for any other key. */
export function markerKeyAction(key: string): MarkerKeyAction | null {
  if (Object.hasOwn(ARROWS, key)) return { type: "nudge", direction: ARROWS[key]! };
  if (key === "Delete" || key === "Backspace") return { type: "remove" };
  return null;
}
