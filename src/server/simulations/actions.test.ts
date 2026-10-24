import { describe, expect, it } from "vitest";
import {
  simulateGypsumAction,
  simulateLimingAction,
  simulatePhosphorusAction,
  simulatePotassiumAction,
} from "./actions";
import { simulateGypsum } from "./gypsum";
import { simulateLiming } from "./liming";
import { simulatePhosphorus } from "./phosphorus";
import { simulatePotassium } from "./potassium";

const phosphorusInput = {
  current: 6,
  target: 18,
  depthCm: 20,
  products: [{ productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 }],
};
const potassiumInput = {
  current: 40,
  potassiumUnit: "mg/dm3",
  target: 0.3,
  depthCm: 20,
  products: [{ productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70 }],
};
const limingInput = {
  baseSaturation: 34.6,
  targetBaseSaturation: 70,
  potentialCec: 9.48,
  depthCm: 20,
  products: [{ productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 }],
};
const gypsumInput = {
  clayPercent: 42,
  products: [{ productId: "agriculturalGypsum", calciumPercent: 17, sulfurPercent: 14 }],
};

describe("simulation server actions", () => {
  it("should resolve to the phosphorus simulation", async () => {
    await expect(simulatePhosphorusAction(phosphorusInput)).resolves.toEqual(simulatePhosphorus(phosphorusInput));
  });

  it("should resolve to the potassium simulation", async () => {
    await expect(simulatePotassiumAction(potassiumInput)).resolves.toEqual(simulatePotassium(potassiumInput));
  });

  it("should resolve to the liming simulation", async () => {
    await expect(simulateLimingAction(limingInput)).resolves.toEqual(simulateLiming(limingInput));
  });

  it("should resolve to the gypsum simulation", async () => {
    await expect(simulateGypsumAction(gypsumInput)).resolves.toEqual(simulateGypsum(gypsumInput));
  });

  it("should resolve to field errors for invalid input", async () => {
    const response = await simulateLimingAction({ ...limingInput, products: [] });

    expect(response.ok).toBe(false);
  });
});
