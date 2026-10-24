import type { ClassStatus, ProductKind } from "@/reference-data";

export type ReviewState = "pending" | "stoichiometric";

export type CalculationRuleRow = {
  id: string;
  label: string;
  formula: string;
  sources: string;
  review: ReviewState;
  assumption: string | null;
};

export type InterpretationClassRow = {
  classKey: string;
  status: ClassStatus;
  interval: string;
};

export type InterpretationRuleView = {
  id: string;
  attributeLabel: string;
  methodLabel: string;
  clayBandLabel: string | null;
  unitLabel: string;
  sources: string;
  review: ReviewState;
  rows: InterpretationClassRow[];
};

export type LabeledValue = { label: string; value: string };

export type NutrientTargetRow = { clayBand: string; phosphorus: string; potassium: string };

export type ProductTable = {
  kind: ProductKind;
  title: string;
  columns: string[];
  rows: { id: string; label: string; values: string[] }[];
};
