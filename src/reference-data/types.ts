import type { Interval, Unit } from "@/agronomy/types";

export type SourceId =
  | "pauletti-motta-2019"
  | "sobral-2015"
  | "teixeira-2017"
  | "brasil-lima-cravo-2020"
  | "raij-1997"
  | "sousa-lobato-2004"
  | "caires-guimaraes-2016";

/** A bibliographic reference; `citation` follows ABNT (bibliographic data kept in Portuguese). */
export type Source = { id: SourceId; shortCitation: string; citation: string };

export type ClayBandKey = "lte15" | "gt15lte35" | "gt35lte60" | "gt60";

/** Clay band expressed as a percent-clay interval. */
export type ClayBand = { key: ClayBandKey; interval: Interval };

export type AttributeKey =
  | "phCaCl2"
  | "phosphorus"
  | "potassium"
  | "calcium"
  | "magnesium"
  | "carbon"
  | "aluminum"
  | "potentialAcidity"
  | "baseSaturation"
  | "aluminumSaturation"
  | "clay"
  | "sand"
  | "silt";

export type ClassStatus = "adequate" | "attention";

export type InterpretationClass = { classKey: string; interval: Interval; status: ClassStatus };

export type InterpretationRule = {
  id: string;
  attribute: AttributeKey;
  unit: Unit;
  method: string;
  conditions: { clayBand?: ClayBandKey };
  /** Ordered ascending and contiguous. */
  classes: InterpretationClass[];
  sourceIds: SourceId[];
  needsReview: boolean;
  reviewNote?: string;
};

export type LimeProduct = {
  id: string;
  kind: "lime";
  prnt: number;
  caoPercent: number;
  mgoPercent: number;
  needsReview: boolean;
};

export type GypsumProduct = {
  id: string;
  kind: "gypsum";
  calciumPercent: number;
  sulfurPercent: number;
  needsReview: boolean;
};

export type PhosphorusSource = {
  id: string;
  kind: "phosphorus";
  p2o5Percent: number;
  efficiencyPercent: number;
  needsReview: boolean;
};

export type PotassiumSource = {
  id: string;
  kind: "potassium";
  k2oPercent: number;
  efficiencyPercent: number;
  needsReview: boolean;
};

export type Product = LimeProduct | GypsumProduct | PhosphorusSource | PotassiumSource;

export type ProductKind = Product["kind"];

export type ProductOfKind<K extends ProductKind> = Extract<Product, { kind: K }>;

export type ProductCatalog = { [K in ProductKind]: ProductOfKind<K>[] };

export type CalculationRuleId =
  | "baseSum"
  | "effectiveCec"
  | "potentialCec"
  | "baseSaturation"
  | "aluminumSaturation"
  | "potassiumConversion"
  | "calciumMagnesiumDerivation"
  | "limingRequirement"
  | "limingSupply"
  | "limingScenario"
  | "phosphorusRaise"
  | "potassiumRaise"
  | "gypsumRequirement"
  | "gypsumRequirementCec"
  | "gypsumCriteria";

export type CalculationRule = {
  id: CalculationRuleId;
  /** Symbolic, language-neutral formula. */
  formula: string;
  sourceIds: SourceId[];
  needsReview: boolean;
  assumptionKey?: string;
};
