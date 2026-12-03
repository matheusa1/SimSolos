import { ptBR } from "@/i18n/pt-BR";
import type { HistoryItemView } from "./item-view";

const { remove, interpretedAt, sampling } = ptBR.history;

export type DeletionTexts = { label: string; title: string; text: string; confirm: string; submitting: string; cancel: string; action: string };

/** The texts that differ between the kinds of history item. */
export type KindTexts = { dateLabel: string; remove: DeletionTexts };

const KIND_TEXTS: Record<HistoryItemView["kind"], KindTexts> = {
  analysis: { dateLabel: interpretedAt, remove },
  sampling: { dateLabel: sampling.updatedAt, remove: { ...remove, ...sampling.remove } },
};

export function kindTexts(kind: HistoryItemView["kind"]): KindTexts {
  return KIND_TEXTS[kind];
}
