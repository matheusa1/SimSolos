import { ptBR } from "@/i18n/pt-BR";

/** The latest outcome of saving the sampling: a failure, a success, or another sampling took over. */
export type SyncNoticeEvent = "failed" | "too-large" | "saved" | "reset";

/** The visible notice about saving; null when there is nothing to say. */
export type SyncNotice = { message: string; retryable: boolean } | null;

export const NO_SYNC_NOTICE: SyncNotice = null;

const FAILED: SyncNotice = { message: ptBR.csvImport.samples.syncFailed, retryable: true };
const TOO_LARGE: SyncNotice = { message: ptBR.csvImport.samples.syncTooLarge, retryable: false };

/**
 * The failure notice holds while the failure is the latest outcome: only a later successful save or
 * rewrite, or applying or discarding a sampling, takes it away (CA02). Moving between samples is no
 * outcome, so it never hides it. A sampling too large to save offers no retry.
 */
export function syncNoticeAfter(current: SyncNotice, event: SyncNoticeEvent): SyncNotice {
  if (event === "failed") return current ?? FAILED;
  return event === "too-large" ? TOO_LARGE : NO_SYNC_NOTICE;
}
