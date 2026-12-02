import { describe, expect, it, vi } from "vitest";
import { focusAfterRemoval } from "./focus-after-removal";

function frames() {
  const queue: Array<() => void> = [];
  return { schedule: (task: () => void) => queue.push(task), step: () => queue.shift()?.() };
}

describe("focusAfterRemoval", () => {
  it("CA10: waits until the removed element is gone, then focuses", () => {
    const { schedule, step } = frames();
    const focus = vi.fn();
    let gone = false;
    focusAfterRemoval({ isGone: () => gone, focus, schedule, maxFrames: 10 });
    step();
    expect(focus).not.toHaveBeenCalled();
    gone = true;
    step();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("gives up waiting after the frame limit and focuses anyway", () => {
    const { schedule, step } = frames();
    const focus = vi.fn();
    focusAfterRemoval({ isGone: () => false, focus, schedule, maxFrames: 2 });
    step();
    step();
    step();
    expect(focus).toHaveBeenCalledTimes(1);
  });
});
