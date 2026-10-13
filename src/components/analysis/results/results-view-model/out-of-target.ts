import type { OutOfTargetItem } from "@/agronomy/classification";
import { fillTemplate, formatNumber, formatQuantity } from "@/lib/format";
import { attributeLabel, classLabel, texts } from "./labels";

export type OutOfTargetChipView = { key: string; title: string; description: string };

function outOfTargetChip(item: OutOfTargetItem): OutOfTargetChipView {
  if (item.reason === "belowTarget") {
    return {
      key: `${item.attribute}-${item.reason}`,
      title: texts.outOfTarget.belowTargetTitle,
      description: fillTemplate(texts.outOfTarget.belowTargetText, {
        value: formatNumber(item.value, "percent"),
        target: formatNumber(item.target, "none"),
      }),
    };
  }
  return {
    key: `${item.attribute}-${item.reason}`,
    title: attributeLabel(item.attribute),
    description: fillTemplate(texts.outOfTarget.attentionClassText, {
      value: formatQuantity(item.value, item.unit),
      class: classLabel(item.classKey),
    }),
  };
}

export function outOfTargetChips(items: readonly OutOfTargetItem[]): OutOfTargetChipView[] {
  return items.map(outOfTargetChip);
}
