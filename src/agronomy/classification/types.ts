import type { AttributeKey, ClassStatus, ClayBandKey, SourceId } from "@/reference-data";

import type { Interval, Unit } from "../types";

export type ClassificationRequest = {
  attribute: AttributeKey;
  value: number;
  clayBand?: ClayBandKey | null;
  method?: string;
};

export type NotClassifiableReason = "noRule" | "missingCondition" | "noMatchingInterval";

export type Classification = {
  attribute: AttributeKey;
  value: number;
  /** Rule unit; null when not classifiable. */
  unit: Unit | null;
  classifiable: boolean;
  reason: NotClassifiableReason | null;
  ruleId: string | null;
  classKey: string | null;
  status: ClassStatus | null;
  interval: Interval | null;
  sourceIds: SourceId[];
};
