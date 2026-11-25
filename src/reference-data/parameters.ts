import type { ClayBandKey, SourceId } from "./types";

type Reviewable = { readonly sourceIds: readonly SourceId[]; readonly needsReview: boolean };

export type LimingParameters = Reviewable & {
  readonly referenceDepthCm: number;
  readonly defaultTargetBaseSaturation: number;
};

export type CalciumMagnesiumTolerance = { readonly cmolcDm3: number; readonly needsReview: boolean };

export type NutrientTarget = { readonly phosphorusMgDm3: number; readonly potassiumCmolcDm3: number };

/** Default targets for raising P and K, keyed by clay band. */
export type NutrientTargets = Reviewable & { readonly byClayBand: { readonly [K in ClayBandKey]: NutrientTarget } };

export const gypsumMethods = ["calciumCec", "clay50", "clay60"] as const;
export type GypsumMethod = (typeof gypsumMethods)[number];
/** Method used when the user does not choose one (elevation of Ca saturation on the effective CEC). */
export const DEFAULT_GYPSUM_METHOD: GypsumMethod = "calciumCec";

export type GypsumParameters = Reviewable & {
  /** NG factor (kg/ha per % clay) of the clay-content methods. */
  readonly clayFactorsKgHaPerPercent: { readonly clay50: number; readonly clay60: number };
  /** NG (t/ha) = (targetFraction × CTCe − Ca) × factorTHaPerCmolc. */
  readonly calciumSaturation: { readonly targetFraction: number; readonly factorTHaPerCmolc: number };
  readonly methodSourceIds: Readonly<Record<GypsumMethod, readonly SourceId[]>>;
  readonly referenceCalciumPercent: number;
  /** Calcium saturation of the 20–40 cm CTCe below which the calciumCec method indicates gypsum. */
  readonly calciumSaturationIndicationPercent: number;
  /** Subsoil (20–40 cm) thresholds; any one met indicates gypsum. */
  readonly subsoilCriteria: {
    readonly calciumBelowCmolcDm3: number;
    readonly aluminumAboveCmolcDm3: number;
    readonly aluminumSaturationAbovePercent: number;
  };
};

/** Carbon (g/dm3) = organic matter (g/dm3) / divisor (Van Bemmelen). */
export type OrganicMatterToCarbonParameters = Reviewable & { readonly divisor: number };

export type ReferenceParameters = {
  readonly liming: LimingParameters;
  readonly calciumMagnesiumTolerance: CalciumMagnesiumTolerance;
  readonly nutrientTargets: NutrientTargets;
  readonly gypsum: GypsumParameters;
  readonly organicMatterToCarbon: OrganicMatterToCarbonParameters;
};

export const parameters: ReferenceParameters = {
  liming: {
    referenceDepthCm: 20,
    defaultTargetBaseSaturation: 70,
    sourceIds: ["pauletti-motta-2019"],
    needsReview: true,
  },
  calciumMagnesiumTolerance: { cmolcDm3: 0.1, needsReview: true },
  nutrientTargets: {
    byClayBand: {
      lte15: { phosphorusMgDm3: 22, potassiumCmolcDm3: 0.3 },
      gt15lte35: { phosphorusMgDm3: 18, potassiumCmolcDm3: 0.3 },
      gt35lte60: { phosphorusMgDm3: 10, potassiumCmolcDm3: 0.3 },
      gt60: { phosphorusMgDm3: 5, potassiumCmolcDm3: 0.3 },
    },
    sourceIds: ["pauletti-motta-2019"],
    needsReview: true,
  },
  gypsum: {
    clayFactorsKgHaPerPercent: { clay50: 50, clay60: 60 },
    calciumSaturation: { targetFraction: 0.6, factorTHaPerCmolc: 6.4 },
    methodSourceIds: {
      calciumCec: ["caires-guimaraes-2018"],
      clay50: ["sousa-lobato-2004", "brasil-lima-cravo-2020"],
      clay60: ["raij-1997"],
    },
    referenceCalciumPercent: 17,
    calciumSaturationIndicationPercent: 54,
    subsoilCriteria: { calciumBelowCmolcDm3: 0.5, aluminumAboveCmolcDm3: 0.5, aluminumSaturationAbovePercent: 20 },
    sourceIds: ["sousa-lobato-2004", "brasil-lima-cravo-2020"],
    needsReview: true,
  },
  organicMatterToCarbon: { divisor: 1.724, sourceIds: ["teixeira-2017"], needsReview: false },
};
