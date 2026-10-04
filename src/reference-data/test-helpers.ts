import { expect } from "vitest";
import type { Interval } from "@/agronomy/types";

/** Asserts intervals are ascending, contiguous, non-overlapping and unbounded at both ends. */
export function expectContiguousIntervals(intervals: Interval[]): void {
  expect(intervals.length).toBeGreaterThan(0);
  expect(intervals.at(0)?.min).toBeNull();
  expect(intervals.at(-1)?.max).toBeNull();
  intervals.forEach((interval, index) => {
    const previous = intervals[index - 1];
    if (previous) expect(interval.min).toBe(previous.max);
    if (index < intervals.length - 1) expect(interval.max).not.toBeNull();
    if (interval.min !== null && interval.max !== null) {
      expect(interval.max).toBeGreaterThan(interval.min);
    }
  });
}
