import { describe, expect, it } from "vitest";
import { clayBands } from "./clay-bands";
import { expectContiguousIntervals } from "./test-helpers";

describe("clayBands", () => {
  it("should list the four clay bands in ascending order", () => {
    expect(clayBands.map((band) => band.key)).toEqual(["lte15", "gt15lte35", "gt35lte60", "gt60"]);
  });

  it("should cover the whole clay range with contiguous intervals", () => {
    expectContiguousIntervals(clayBands.map((band) => band.interval));
  });

  it("should split clay at 15, 35 and 60 percent", () => {
    expect(clayBands.map((band) => band.interval.max)).toEqual([15, 35, 60, null]);
  });
});
