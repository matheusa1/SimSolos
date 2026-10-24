export type NutrientSourceParameters = { concentrationPercent: number; efficiencyPercent: number };

export type NutrientRaiseInput = {
  current: number;
  target: number;
  depthCm: number;
  source: NutrientSourceParameters;
};

export type NutrientRaiseResult = {
  needed: boolean;
  /** Element (P or K), kg/ha */
  elementKgHa: number;
  /** Oxide equivalent (P₂O₅ or K₂O), kg/ha */
  oxideKgHa: number;
  /** Product dose, kg/ha */
  doseKgHa: number;
  /** Estimated soil level after the dose, same unit as the current level */
  estimatedAfter: number;
};
