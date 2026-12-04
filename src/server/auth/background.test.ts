import { afterEach, describe, expect, it, vi } from "vitest";

const after = vi.fn();
vi.mock("next/server", () => ({ after }));

const { runAfterResponse } = await import("./background");

describe("runAfterResponse", () => {
  afterEach(() => after.mockReset());

  it("hands the task to Next.js after() so it outlives the response", () => {
    const task = Promise.resolve();
    runAfterResponse(task);
    expect(after).toHaveBeenCalledWith(task);
  });

  it("does not throw outside a request scope and lets the task keep running", async () => {
    after.mockImplementation(() => {
      throw new Error("`after` was called outside a request scope.");
    });
    let finished = false;
    const task = Promise.resolve().then(() => {
      finished = true;
    });
    expect(() => runAfterResponse(task)).not.toThrow();
    await task;
    expect(finished).toBe(true);
  });
});
