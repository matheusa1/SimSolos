import { describe, expect, it } from "vitest";
import type { SamplePoint } from "@/interpolation/types";
import { availableElements, meanClay } from "./elements";

const point = (values: SamplePoint["values"]): SamplePoint => ({ id: "x", lng: 0, lat: 0, values });

describe("availableElements", () => {
  it("CA02: lists only elements with at least one value, in scale order", () => {
    const points = [point({ potassium: 0.2, phosphorus: undefined }), point({ phosphorus: 8, carbon: undefined })];
    expect(availableElements(points)).toEqual(["phosphorus", "potassium"]);
  });

  it("is empty without points", () => {
    expect(availableElements([])).toEqual([]);
  });
});

describe("meanClay", () => {
  it("averages the clay of samples that have it", () => {
    expect(meanClay([point({ clayPercent: 20 }), point({}), point({ clayPercent: 40 })])).toBe(30);
  });

  it("is null when no sample has clay", () => {
    expect(meanClay([point({ phosphorus: 3 })])).toBeNull();
  });
});
