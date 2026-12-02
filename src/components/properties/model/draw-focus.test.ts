import { describe, expect, it } from "vitest";
import type { DrawControlsState } from "./draw-controls-state";
import { focusTargetAfter } from "./draw-focus";

function controls(overrides: Partial<DrawControlsState>): DrawControlsState {
  return { canAddVertex: true, canUndo: true, canClear: true, canClose: true, ...overrides };
}

describe("focusTargetAfter", () => {
  it("CA18: keeps focus where it is while the used control stays enabled", () => {
    expect(focusTargetAfter("undo", controls({}))).toBeNull();
  });

  it("CA18: moves focus to add vertex after clearing the draft", () => {
    expect(focusTargetAfter("clear", controls({ canUndo: false, canClear: false, canClose: false }))).toBe("addVertex");
  });

  it("CA18: moves focus to add vertex when undo removes the last vertex", () => {
    expect(focusTargetAfter("undo", controls({ canUndo: false, canClear: false, canClose: false }))).toBe("addVertex");
  });

  it("CA18: moves focus to undo after closing, since add vertex is disabled", () => {
    const closed = controls({ canAddVertex: false, canClose: false });
    expect(focusTargetAfter("close", closed)).toBe("undo");
  });

  it("CA18: moves focus to clear when only clear is left", () => {
    const onlyClear = controls({ canAddVertex: false, canUndo: false, canClose: false });
    expect(focusTargetAfter("close", onlyClear)).toBe("clear");
  });

  it("returns null when every control is disabled", () => {
    const none = controls({ canAddVertex: false, canUndo: false, canClear: false, canClose: false });
    expect(focusTargetAfter("clear", none)).toBeNull();
  });
});
