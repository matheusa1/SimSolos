import { ptBR } from "@/i18n/pt-BR";
import type { OfferStep } from "./offer-state";

/** While true the dialog cannot be closed or answered again. */
export const isImporting = (step: OfferStep | null): boolean => step?.kind === "question" && step.importing;

export function acceptLabel({ importing, failed }: { importing: boolean; failed: boolean }): string {
  if (importing) return ptBR.accountImport.importing;
  return failed ? ptBR.accountImport.retry : ptBR.accountImport.accept;
}
