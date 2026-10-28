import { describe, expect, it } from "vitest";
import { parameters, products } from "@/reference-data";
import { correctionConfigSchema } from "@/server/schemas/analysis";
import { parseInput } from "@/server/schemas/parse";
import { defaultCorrectionConfig, defaultTargets } from "./defaults";

describe("defaultCorrectionConfig", () => {
  it("should use the first catalog product of each kind and the default K saturation", () => {
    const [lime] = products.lime;
    const [phosphorus] = products.phosphorus;
    const [potassium] = products.potassium;
    expect(defaultCorrectionConfig()).toEqual({
      lime: { productId: lime?.id, prnt: lime?.prnt, caoPercent: lime?.caoPercent, mgoPercent: lime?.mgoPercent },
      phosphorus: {
        productId: phosphorus?.id,
        p2o5Percent: phosphorus?.p2o5Percent,
        efficiencyPercent: phosphorus?.efficiencyPercent,
        targetMgDm3: undefined,
      },
      potassium: {
        productId: potassium?.id,
        k2oPercent: potassium?.k2oPercent,
        efficiencyPercent: potassium?.efficiencyPercent,
        targetSaturationPercent: 2.5,
      },
    });
  });

  it("should pass the correction config schema", () => {
    expect(parseInput(correctionConfigSchema, defaultCorrectionConfig()).ok).toBe(true);
  });
});

describe("defaultTargets", () => {
  it("should return the reference P and K targets for the clay band", () => {
    expect(defaultTargets("gt35lte60")).toEqual({ phosphorusMgDm3: 10, potassiumCmolcDm3: 0.3 });
    expect(defaultTargets("lte15")).toEqual(parameters.nutrientTargets.byClayBand.lte15);
  });
});
