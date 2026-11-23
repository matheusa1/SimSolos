import type { CostBenefitPoint } from "./simulation-results-model";

/** 1 puts the label right of the point; -1 flips it left when the point sits in the right half of the cost range. */
export function labelSide(points: CostBenefitPoint[], index: number): 1 | -1 {
  const costs = points.map((point) => point.cost);
  const middle = (Math.min(...costs) + Math.max(...costs)) / 2;
  return (points[index]?.cost ?? 0) > middle ? -1 : 1;
}
