import type { DrawControlsState } from "./draw-controls-state";

export type DrawControl = "addVertex" | "undo" | "clear" | "close";

const ENABLED_FLAG: Record<DrawControl, keyof DrawControlsState> = {
  addVertex: "canAddVertex",
  undo: "canUndo",
  clear: "canClear",
  close: "canClose",
};

const FALLBACK_ORDER: DrawControl[] = ["addVertex", "undo", "clear", "close"];

/**
 * Control that should receive focus after `used` ran, or null to leave it.
 * A disabled button drops focus to <body>, so focus moves to the first
 * control still enabled (CA18).
 */
export function focusTargetAfter(used: DrawControl, after: DrawControlsState): DrawControl | null {
  if (after[ENABLED_FLAG[used]]) return null;
  return FALLBACK_ORDER.find((control) => after[ENABLED_FLAG[control]]) ?? null;
}
