import { clayBands } from "../clay-bands";
import type { ClayBandKey, InterpretationRule } from "../types";
import { contiguousClasses, fiveLevels, provisional } from "./class-specs";

const phosphorusUpperBounds: Record<ClayBandKey, number[]> = {
  lte15: [6, 12, 18, 25],
  gt15lte35: [5, 10, 15, 20],
  gt35lte60: [3, 5, 8, 12],
  gt60: [2, 3, 4, 6],
};

export const phosphorusRules: InterpretationRule[] = clayBands.map((band) => ({
  id: `phosphorus-mehlich1-${band.key}`,
  attribute: "phosphorus",
  unit: "mg/dm3",
  method: "mehlich1",
  conditions: { clayBand: band.key },
  classes: contiguousClasses(fiveLevels, phosphorusUpperBounds[band.key]),
  sourceIds: ["sousa-lobato-2004"],
  ...provisional,
}));
