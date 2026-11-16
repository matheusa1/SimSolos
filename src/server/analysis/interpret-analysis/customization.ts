import type { Classification } from "@/agronomy/classification";
import { noteStep } from "@/agronomy/trace";
import type { NoteStep } from "@/agronomy/types";
import type { AttributeKey, InterpretationOverrides } from "@/reference-data";

/** Attributes whose classification used a customized rule, in classification order, without repeats. */
export function customizedAttributes(
  classifications: readonly Classification[],
  overrides: InterpretationOverrides,
): AttributeKey[] {
  const attributes = classifications
    .filter((item) => item.ruleId !== null && overrides[item.ruleId] !== undefined)
    .map((item) => item.attribute);
  return Array.from(new Set(attributes));
}

export function customizationNotes(attributes: readonly AttributeKey[]): NoteStep[] {
  return attributes.map((attribute) => noteStep("classification.customizedRule", { attribute }));
}
