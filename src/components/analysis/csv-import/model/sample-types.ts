import type { AnalysisFieldName, AnalysisFormValues } from "../../analysis-form-model";

export type SampleStatus = "ok" | "incomplete" | "error";

export type Sample = {
  id: string;
  name: string;
  values: AnalysisFormValues;
  /** Fields filled by derivation instead of read from the file. */
  calculated: AnalysisFieldName[];
  status: SampleStatus;
};

/** Required information that neither a column nor a derivation can provide. */
export type MissingInfo =
  | "clayPercent"
  | "phosphorus"
  | "carbon"
  | "phCaCl2"
  | "aluminum"
  | "potentialAcidity"
  | "potassium"
  | "calciumMagnesium";
