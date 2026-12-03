import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { SamplingListItem } from "@/server/history/history-types";
import { propertyText, type HistoryItemView } from "./item-view";

const texts = ptBR.history.sampling;

/** The date of the last change is not part of the title: it shows on the "Alterada em" line, in the user's time zone. */
function title({ fileName }: SamplingListItem): string {
  return fileName || texts.untitled;
}

function countText(count: number, one: string, many: string): string {
  return count === 1 ? one : fillTemplate(many, { count });
}

function detailText({ sampleCount, placedCount }: SamplingListItem): string {
  return fillTemplate(texts.counts, {
    samples: countText(sampleCount, texts.sampleOne, texts.sampleMany),
    placed: countText(placedCount, texts.placedOne, texts.placedMany),
  });
}

/** A saved sampling as a history item: it opens, but it has no name to rename and no lab summary (CA04, CA07). */
export function samplingItemView(item: SamplingListItem): HistoryItemView {
  return {
    kind: "sampling",
    id: item.id,
    title: title(item),
    sampleText: null,
    name: "",
    interpretedAt: item.updatedAt.toISOString(),
    openHref: `/analysis?sampling=${encodeURIComponent(item.id)}`,
    propertyText: propertyText(item.propertyName),
    detailText: detailText(item),
    summary: [],
  };
}
