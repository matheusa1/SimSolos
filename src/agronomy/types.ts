export type Unit =
  | "cmolc/dm3"
  | "mg/dm3"
  | "g/dm3"
  | "percent"
  | "t/ha"
  | "kg/ha"
  | "cm"
  | "pH"
  | "none";

export type Operand = { symbol: string; value: number; unit: Unit };

export type FormulaStep = {
  kind: "formula";
  key: string;
  expression: string;
  inputs: Operand[];
  result: Operand;
  sourceIds?: string[];
  assumptionKey?: string;
};

/** Half-open interval (min; max]; null means unbounded on that side. */
export type Interval = { min: number | null; max: number | null };

export type ClassificationStep = {
  kind: "classification";
  key: string;
  attribute: string;
  value: number;
  unit: Unit;
  ruleId: string | null;
  interval: Interval | null;
  classKey: string | null;
  status: "adequate" | "attention" | null; // null when not classifiable
  conditions: Record<string, string>;
  sourceIds: string[];
};

export type NoteStep = {
  kind: "note";
  key: string;
  params?: Record<string, number | string>;
};

export type CalculationStep = FormulaStep | ClassificationStep | NoteStep;

export type Traced<T> = { value: T; steps: CalculationStep[] };
