import type { CostBenefitPoint } from "./simulation-results-model";

/** 1 puts the label right of the point; -1 flips it left when the point sits in the right half of the dose range. */
export function labelSide(points: CostBenefitPoint[], index: number): 1 | -1 {
  const doses = points.map((point) => point.dose);
  const middle = (Math.min(...doses) + Math.max(...doses)) / 2;
  return (points[index]?.dose ?? 0) > middle ? -1 : 1;
}
