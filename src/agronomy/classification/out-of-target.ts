import type { AttributeKey } from "@/reference-data";

import { noteStep, traced } from "../trace";
import type { NoteStep, Traced, Unit } from "../types";
import type { Classification } from "./types";

export type OutOfTargetItem =
  | { attribute: AttributeKey; reason: "attentionClass"; value: number; classKey: string; unit: Unit }
  | { attribute: "baseSaturation"; reason: "belowTarget"; value: number; target: number; unit: "percent" };

function outOfTargetNote(item: OutOfTargetItem): NoteStep {
  if (item.reason === "belowTarget") {
    return noteStep("outOfTarget.belowTarget", { value: item.value, target: item.target });
  }
  return noteStep("outOfTarget.attentionClass", {
    attribute: item.attribute,
    classKey: item.classKey,
    value: item.value,
  });
}

function attentionItem(classification: Classification): OutOfTargetItem[] {
  const { classifiable, status, classKey, unit } = classification;
  if (!classifiable || status !== "attention" || classKey === null || unit === null) return [];
  return [{ attribute: classification.attribute, reason: "attentionClass", value: classification.value, classKey, unit }];
}

/**
 * Lists base saturation below target (first) followed by every attention class, in input order.
 * Base saturation already flagged below target is not repeated as an attention class.
 */
export function findOutOfTarget(
  classifications: readonly Classification[],
  baseSaturation: { value: number | null; target: number },
): Traced<OutOfTargetItem[]> {
  const { value, target } = baseSaturation;
  const belowTarget: OutOfTargetItem[] =
    value !== null && value < target
      ? [{ attribute: "baseSaturation", reason: "belowTarget", value, target, unit: "percent" }]
      : [];
  const attentionItems = classifications
    .filter((classification) => belowTarget.length === 0 || classification.attribute !== "baseSaturation")
    .flatMap(attentionItem);
  const items = [...belowTarget, ...attentionItems];
  return traced(items, items.map(outOfTargetNote));
}
