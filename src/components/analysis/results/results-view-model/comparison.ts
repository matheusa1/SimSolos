import { formatQuantity } from "@/lib/format";
import type { ClassRef, ComparisonRow } from "@/server/analysis/interpret-analysis";
import { attributeLabel, common, type LabeledKey } from "./labels";

export type ComparisonRowView = {
  attribute: LabeledKey;
  label: string;
  before: string;
  beforeClass: ClassRef | null;
  after: string;
  afterClass: ClassRef | null;
};

function afterText(row: ComparisonRow): string {
  if (row.after === null) return common.notEstimated;
  return formatQuantity(row.after, row.unit);
}

function comparisonRow(row: ComparisonRow): ComparisonRowView {
  return {
    attribute: row.attribute,
    label: attributeLabel(row.attribute),
    before: formatQuantity(row.before, row.unit),
    beforeClass: row.beforeClass,
    after: afterText(row),
    afterClass: row.afterClass,
  };
}

export function comparisonRows(rows: readonly ComparisonRow[]): ComparisonRowView[] {
  return rows.map(comparisonRow);
}
