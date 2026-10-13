import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { sources, type SourceId } from "@/reference-data";
import type { ReviewState } from "./types";

export const { common, references, trace } = ptBR;

export const MAIN_SOURCE_ID: SourceId = "pauletti-motta-2019";

export function reviewState(needsReview: boolean): ReviewState {
  if (needsReview) return "pending";
  return "stoichiometric";
}

export function shortCitations(sourceIds: readonly SourceId[]): string {
  return sourceIds.map((id) => sources[id].shortCitation).join("; ");
}

export function lookup(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export function unitLabel(unit: Unit): string {
  return lookup(common.units, unit) || common.emptyValue;
}

export function mainSourceCitation(): string {
  return sources[MAIN_SOURCE_ID].citation;
}

export function bibliography(): { id: SourceId; citation: string }[] {
  return Object.values(sources)
    .map((source) => ({ id: source.id, citation: source.citation }))
    .sort((a, b) => a.citation.localeCompare(b.citation, "pt-BR"));
}
