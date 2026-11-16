import { ptBR } from "@/i18n/pt-BR";
import type { InterpretationRule } from "@/reference-data";

const { common, references } = ptBR;

export type RuleBoundField = { index: number; label: string; unit: string };

function classLabel(classKey: string): string {
  const classes: Record<string, string> = common.classes;
  return classes[classKey] ?? classKey;
}

/** One field per bound, named after the class it closes ("Limite superior de Baixo"). */
export function ruleBoundFields(rule: InterpretationRule): RuleBoundField[] {
  const units: Record<string, string> = common.units;
  return rule.classes.slice(0, -1).map((item, index) => ({
    index,
    label: `${references.editor.boundLabelPrefix} ${classLabel(item.classKey)}`,
    unit: units[rule.unit] ?? "",
  }));
}

export type RuleEditorField = RuleBoundField & { value: string; error: string[] | undefined };

/** Bound fields with the typed text and the message of each one, ready to render. */
export function ruleEditorFields(
  rule: InterpretationRule,
  values: readonly string[],
  errors: readonly (string | null)[],
): RuleEditorField[] {
  return ruleBoundFields(rule).map((field) => {
    const error = errors[field.index] ?? null;
    return { ...field, value: values[field.index] ?? "", error: error === null ? undefined : [error] };
  });
}
