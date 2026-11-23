import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { elementLabel } from "./csv-import-labels";
import type { MappingElement } from "./model/mapping-types";
import { convertedPreview } from "./model/wizard-preview";
import type { WizardState } from "./model/wizard-state";

const texts = ptBR.csvImport.columns;
const PREVIEW_ROWS = 3;

type Item = { raw: string; converted: string | null };

function itemText({ raw, converted }: Item): string {
  if (converted === null) return raw || ptBR.common.emptyValue;
  return fillTemplate(texts.convertedPreview, { raw, converted });
}

function PreviewItem({ item }: { item: Item }) {
  return <li className="break-words">{itemText(item)}</li>;
}

/** The first values of the mapped column, already converted to the form unit. */
export function ConvertedPreview({ state, element }: { state: WizardState; element: MappingElement }) {
  const items = convertedPreview(state, element, PREVIEW_ROWS);
  if (items.length === 0) return null;
  return (
    <ul
      aria-label={fillTemplate(texts.previewLabel, { element: elementLabel(element) })}
      className="flex min-w-0 flex-col gap-0.5 text-sm text-muted-foreground"
    >
      {items.map((item, index) => (
        <PreviewItem key={index} item={item} />
      ))}
    </ul>
  );
}
