import { describe, expect, it } from "vitest";
import { interpretAnalysis } from "./analysis/interpret-analysis";
import { defaultCorrectionConfig } from "./analysis/defaults";

describe("analysis acceptance scenario", () => {
  it("computes indicators and classes from a complete sample", () => {
    const response = interpretAnalysis(
      {
        sandPercent: "28", siltPercent: "30", phosphorus: "6,4", carbon: "21", phCaCl2: "4,8", aluminum: "0,45",
        potentialAcidity: "6,2", calcium: "2,10", magnesium: "1,0", calciumPlusMagnesium: "", potassium: "0,18",
        potassiumUnit: "cmolc/dm3", targetBaseSaturation: "70",
      },
      defaultCorrectionConfig(),
    );
    expect(response.ok).toBe(true);
    if (!response.ok) return;
    expect(response.result.indicators.baseSum).toBeCloseTo(3.28, 10);
    expect(response.result.indicators.potentialCec).toBeCloseTo(9.48, 10);
    expect(response.result.soil).toMatchObject({ clayPercent: 42, clayBand: "gt35lte60" });
  });
});
