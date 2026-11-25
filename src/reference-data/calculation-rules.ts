import type { CalculationRule, SourceId } from "./types";

const indicatorSources: SourceId[] = ["teixeira-2017", "pauletti-motta-2019"];
const limingSources: SourceId[] = ["pauletti-motta-2019"];
const nutrientRaiseSources: SourceId[] = ["pauletti-motta-2019", "sobral-2015"];
const gypsumSources: SourceId[] = ["sousa-lobato-2004", "brasil-lima-cravo-2020"];
const conversionSources: SourceId[] = ["sobral-2015"];

/** Catalog of formulas used by the engine, for the references screen and audit links. */
export const calculationRules: CalculationRule[] = [
  { id: "baseSum", formula: "SB = Ca²⁺ + Mg²⁺ + K⁺", sourceIds: indicatorSources, needsReview: false },
  { id: "effectiveCec", formula: "t = SB + Al³⁺", sourceIds: indicatorSources, needsReview: false },
  { id: "potentialCec", formula: "T = SB + (H + Al)", sourceIds: indicatorSources, needsReview: false },
  { id: "baseSaturation", formula: "V = 100 × SB / T", sourceIds: indicatorSources, needsReview: false },
  { id: "aluminumSaturation", formula: "m = 100 × Al³⁺ / t", sourceIds: indicatorSources, needsReview: false },
  {
    id: "potassiumConversion",
    formula: "K⁺ (cmolc/dm³) = K (mg/dm³) / 390,98",
    sourceIds: conversionSources,
    needsReview: false,
  },
  {
    id: "calciumMagnesiumDerivation",
    formula: "Mg²⁺ = (Ca²⁺ + Mg²⁺) − Ca²⁺; Ca²⁺ = (Ca²⁺ + Mg²⁺) − Mg²⁺",
    sourceIds: ["teixeira-2017"],
    needsReview: false,
  },
  {
    id: "limingRequirement",
    formula: "NC = (V₂ − V₁) × T / PRNT × (p / 20)",
    sourceIds: limingSources,
    needsReview: true,
  },
  {
    id: "limingSupply",
    formula: "ΔCa²⁺ = NC × 1000 × CaO% × PRNT% / (28,04 × p); ΔMg²⁺ = NC × 1000 × MgO% × PRNT% / (20,15 × p)",
    sourceIds: limingSources,
    needsReview: true,
    assumptionKey: "limingReactiveFraction",
  },
  {
    id: "limingScenario",
    formula: "N = ΔCa²⁺ + ΔMg²⁺; Al' = max(0, Al − N); (H+Al)' = max(0, H+Al − N)",
    sourceIds: limingSources,
    needsReview: true,
  },
  {
    id: "phosphorusRaise",
    formula: "P2O5 = (P_meta − P) × 0,1 × p × 2,2914; dose = P2O5 / conc% / efic%",
    sourceIds: nutrientRaiseSources,
    needsReview: true,
  },
  {
    id: "potassiumRaise",
    formula: "K2O = (K_meta − K) × 39,098 × p × 1,2046; dose = K2O / conc% / efic%",
    sourceIds: nutrientRaiseSources,
    needsReview: true,
  },
  {
    id: "gypsumRequirement",
    formula: "NG = (50 ou 60) × argila% × Ca_ref% / Ca_produto%",
    sourceIds: gypsumSources,
    needsReview: true,
  },
  {
    id: "gypsumRequirementCec",
    formula: "CTCe = K + Mg + Ca + Al; NG (t/ha) = (0,6 × CTCe − Ca) × 6,4; dose = NG × Ca_ref% / Ca_produto%",
    sourceIds: ["caires-guimaraes-2018"],
    needsReview: true,
  },
  {
    id: "gypsumCriteria",
    formula: "Ca²⁺ < 0,5 ∨ Al³⁺ > 0,5 ∨ m > 20% (20–40 cm)",
    sourceIds: gypsumSources,
    needsReview: true,
  },
];
