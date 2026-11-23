import { describe, expect, it } from "vitest";
import { labelSide } from "./cost-benefit-label-side";
import type { CostBenefitPoint } from "./simulation-results-model";

const point = (cost: number): CostBenefitPoint => ({
  id: String(cost),
  label: "p",
  cost,
  benefit: 1,
  costFormatted: "",
  benefitFormatted: "",
});

describe("labelSide", () => {
  const points = [point(100), point(200), point(400)];

  it("keeps the label on the right for points in the left half of the cost range", () => {
    expect(labelSide(points, 0)).toBe(1);
    expect(labelSide(points, 1)).toBe(1);
  });

  it("flips the label to the left for points in the right half", () => {
    expect(labelSide(points, 2)).toBe(-1);
  });

  it("keeps the label on the right when there is a single point", () => {
    expect(labelSide([point(300)], 0)).toBe(1);
  });
});
