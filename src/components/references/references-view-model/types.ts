import type { AttributeKey, ClassStatus, ProductKind } from "@/reference-data";

export type CalculationRuleRow = {
  id: string;
  label: string;
  formula: string;
  sources: string;
  /** Formula still to be checked against the source. */
  pending: boolean;
  assumption: string | null;
};

export type InterpretationCell = {
  interval: string;
  /** Default value still to be checked against the source; customized values are the user's own. */
  pending: boolean;
};

export type InterpretationClassRow = { classKey: string; status: ClassStatus; cells: InterpretationCell[] };

/** One rule per column; `label` is the clay band when the attribute is split by band. */
export type InterpretationColumn = { ruleId: string; label: string | null };

/** All rules of one attribute in a single table (phosphorus has one column per clay band). */
export type InterpretationTableView = {
  id: AttributeKey;
  attributeLabel: string;
  /** Accessible name of the edit action ("Editar valores de …"). */
  editLabel: string;
  methodLabel: string;
  unitLabel: string;
  sources: string;
  byClayBand: boolean;
  editable: boolean;
  customized: boolean;
  columns: InterpretationColumn[];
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
