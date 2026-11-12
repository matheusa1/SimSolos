/** Customized upper bounds per interpretation rule id; only rules that differ from the default are kept. */
export type InterpretationOverrides = Record<string, number[]>;

export type BoundsIssueKind = "wrongCount" | "outOfRange" | "tooManyDecimals" | "notAscending";

/** `index` is the offending bound; null when the issue concerns the whole list. */
export type BoundsIssue = { index: number | null; kind: BoundsIssueKind };

export type BoundLimits = { min: number; minInclusive?: false; max?: number };

/** Most decimal places a customized bound may have: the precision the tables display for the unit. */
export type BoundDecimals = number;
