import type { ClassStatus, ProductKind } from "@/reference-data";

export type CalculationRuleRow = {
  id: string;
  label: string;
  formula: string;
  sources: string;
  /** Formula still to be checked against the source. */
  pending: boolean;
  assumption: string | null;
};

export type InterpretationClassRow = {
  classKey: string;
  status: ClassStatus;
  interval: string;
  /** Default value still to be checked against the source; customized values are the user's own. */
  pending: boolean;
};

export type InterpretationRuleView = {
  id: string;
  attributeLabel: string;
  /** Attribute plus clay band when the rule has one; names the rule in actions and the editor. */
  name: string;
  /** Accessible name of the edit action ("Editar valores de …"). */
  editLabel: string;
  methodLabel: string;
  clayBandLabel: string | null;
  unitLabel: string;
  sources: string;
  editable: boolean;
  customized: boolean;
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
