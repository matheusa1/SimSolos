import { ptBR } from "@/i18n/pt-BR";

/** The latest outcome of saving the sampling: a failure, a success, or another sampling took over. */
export type SyncNoticeEvent = "failed" | "saved" | "reset";

/** The visible notice about saving; null when there is nothing to say. */
export type SyncNotice = string | null;

export const NO_SYNC_NOTICE: SyncNotice = null;

/**
 * The failure notice holds while the failure is the latest outcome: only a later successful save or
 * rewrite, or applying or discarding a sampling, takes it away (CA02). Moving between samples is no
 * outcome, so it never hides it.
 */
export function syncNoticeAfter(current: SyncNotice, event: SyncNoticeEvent): SyncNotice {
  if (event === "failed") return current ?? ptBR.csvImport.samples.syncFailed;
  return NO_SYNC_NOTICE;
}
