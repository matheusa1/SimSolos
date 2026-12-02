import { describe, expect, it, vi } from "vitest";
import { stopCaptureSafely } from "./capture-teardown";

/** Fake terra-draw whose stop() releases its listeners, then fails like on a removed map. */
function drawOnRemovedMap() {
  const released = { listeners: false };
  const draw = {
    stop: () => {
      released.listeners = true;
      throw new TypeError("Cannot read properties of undefined (reading 'setData')");
    },
  };
  return { draw, released };
}

describe("stopCaptureSafely", () => {
  it("stops terra-draw on a live map", () => {
    const draw = { stop: vi.fn() };
    stopCaptureSafely(draw);
    expect(draw.stop).toHaveBeenCalledOnce();
  });

  it("CT14: never lets a failing stop break the unmount", () => {
    expect(() => stopCaptureSafely(drawOnRemovedMap().draw)).not.toThrow();
  });

  it("CT14: still calls stop on a removed map so listeners and the pending render are released", () => {
    const { draw, released } = drawOnRemovedMap();
    stopCaptureSafely(draw);
    expect(released.listeners).toBe(true);
  });
});
