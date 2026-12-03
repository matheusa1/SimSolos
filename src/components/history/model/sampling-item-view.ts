import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { SamplingListItem } from "@/server/history/history-types";
import { propertyText, type HistoryItemView } from "./item-view";

const texts = ptBR.history.sampling;

const SAMPLING_DATE = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

function title({ fileName, updatedAt }: SamplingListItem): string {
  return fileName || fillTemplate(texts.untitled, { date: SAMPLING_DATE.format(updatedAt) });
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
