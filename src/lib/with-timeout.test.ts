import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withTimeout } from "./with-timeout";

describe("withTimeout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves with the work value and clears the timer", async () => {
    await expect(withTimeout(Promise.resolve("done"), 100, "late")).resolves.toBe("done");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("resolves with the fallback when the work does not settle in time", async () => {
    const result = withTimeout(new Promise<string>(() => undefined), 100, "late");
    await vi.advanceTimersByTimeAsync(100);
    await expect(result).resolves.toBe("late");
  });

  it("calls onTimeout only when the time runs out", async () => {
    const onTimeout = vi.fn();
    const late = withTimeout(new Promise<string>(() => undefined), 100, "late", onTimeout);
    await withTimeout(Promise.resolve("done"), 100, "late", onTimeout);
    expect(onTimeout).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    await late;
    expect(onTimeout).toHaveBeenCalledOnce();
  });
});
