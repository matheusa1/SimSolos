import type { AnalysisListItem } from "./types";

/** A saved sampling as shown in the history list (CA04). */
export type SamplingListItem = {
  kind: "sampling";
  id: string;
  /** Name given to the sampling; the file name when it came from a CSV and was never renamed (CA08). */
  name: string;
  /** Current name of the linked property of the same owner; null when none is linked or it was deleted (CA07). */
  propertyName: string | null;
  sampleCount: number;
  /** Samples with a saved position. */
  placedCount: number;
  updatedAt: Date;
};

export type HistoryListItem = (AnalysisListItem & { kind: "analysis" }) | SamplingListItem;

/** One page of analyses and samplings together; `page` is already clamped to 1..totalPages (totalPages ≥ 1). */
export type HistoryPage = { items: HistoryListItem[]; page: number; totalPages: number };
