import type { AnalysisFieldName, AnalysisFormValues } from "../../analysis-form-model";

export type SampleStatus = "ok" | "incomplete" | "error";

/** Where a plot sits inside the linked property (WGS84). */
export type PlotLocation = { lng: number; lat: number };

/** Imported from a file or typed by the user on the screen. */
export type SampleOrigin = "csv" | "manual";

export type Sample = {
  id: string;
  origin: SampleOrigin;
  name: string;
  values: AnalysisFormValues;
  /** Fields filled by derivation instead of read from the file. */
  calculated: AnalysisFieldName[];
  status: SampleStatus;
  /** Null until the user places the plot on the map. */
  location: PlotLocation | null;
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
