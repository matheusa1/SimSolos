import type { DrawState } from "./draw-state";

const MIN_VERTICES = 3;

export type DrawControlsState = {
  canAddVertex: boolean;
  canUndo: boolean;
  canClear: boolean;
  canClose: boolean;
};

/** Which draw controls are enabled for the current draft (CA18). */
export function drawControlsState(state: DrawState, disabled: boolean): DrawControlsState {
  const editable = !disabled && !state.closed;
  const count = state.vertices.length;
  return {
    canAddVertex: editable,
    canUndo: !disabled && count > 0,
    canClear: !disabled && count > 0,
    canClose: editable && count >= MIN_VERTICES,
  };
}
