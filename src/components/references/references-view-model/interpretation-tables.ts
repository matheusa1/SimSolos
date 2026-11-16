import { fillTemplate, formatInterval } from "@/lib/format";
import {
  applyOverrides,
  interpretationRules,
  isEditableRule,
  type AttributeKey,
  type InterpretationOverrides,
  type InterpretationRule,
  type SourceId,
} from "@/reference-data";
import { common, lookup, references, shortCitations, unitLabel } from "./shared";
import type { InterpretationClassRow, InterpretationColumn, InterpretationTableView } from "./types";

/** Rules grouped by attribute, keeping the order in which each attribute first appears. */
function rulesByAttribute(rules: readonly InterpretationRule[]): InterpretationRule[][] {
  const groups = new Map<AttributeKey, InterpretationRule[]>();
  for (const rule of rules) groups.set(rule.attribute, [...(groups.get(rule.attribute) ?? []), rule]);
  return Array.from(groups.values());
}

function column(rule: InterpretationRule): InterpretationColumn {
  const band = rule.conditions.clayBand;
  return { ruleId: rule.id, label: band === undefined ? null : common.clayBands[band] };
}

/** Rows follow the classes of the first rule; rules of one attribute share the same classes. */
function classRows(rules: readonly InterpretationRule[], overrides: InterpretationOverrides): InterpretationClassRow[] {
  const [first] = rules;
  return (first?.classes ?? []).map((cls, index) => ({
    classKey: cls.classKey,
    status: cls.status,
    cells: rules.map((rule) => ({
      interval: formatInterval(rule.classes[index]?.interval ?? { min: null, max: null }, rule.unit),
      pending: rule.needsReview && overrides[rule.id] === undefined,
    })),
  }));
}

function uniqueSources(rules: readonly InterpretationRule[]): SourceId[] {
  return Array.from(new Set(rules.flatMap((rule) => rule.sourceIds)));
}

function tableView(rules: InterpretationRule[], overrides: InterpretationOverrides): InterpretationTableView {
  const [first] = rules as [InterpretationRule, ...InterpretationRule[]];
  const attributeLabel = common.attributes[first.attribute];
  const columns = rules.map(column);
  return {
    id: first.attribute,
    attributeLabel,
    editLabel: fillTemplate(references.editor.openLabel, { rule: attributeLabel }),
    methodLabel: lookup(common.methods, first.method),
    unitLabel: unitLabel(first.unit),
    sources: shortCitations(uniqueSources(rules)),
    byClayBand: columns.some((entry) => entry.label !== null),
    editable: rules.every(isEditableRule),
    customized: rules.some((rule) => overrides[rule.id] !== undefined),
    columns,
    rows: classRows(rules, overrides),
  };
}

/**
 * Tables of the rules in effect (defaults with the browser's customized bounds applied). Tables split by
 * clay band take a full row, so they come first and the single-column ones pair up below them.
 */
export function interpretationTableViews(
  overrides: InterpretationOverrides = {},
  rules: readonly InterpretationRule[] = interpretationRules,
): InterpretationTableView[] {
  const tables = rulesByAttribute(applyOverrides(rules, overrides)).map((group) => tableView(group, overrides));
  return [...tables.filter((table) => table.byClayBand), ...tables.filter((table) => !table.byClayBand)];
}
