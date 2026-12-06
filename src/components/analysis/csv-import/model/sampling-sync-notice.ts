import { ptBR } from "@/i18n/pt-BR";

/** The latest outcome of saving the sampling: a failure, a success, or another sampling took over. */
export type SyncNoticeEvent =
  | "failed"
  | "too-large"
  | "not-found"
  | "property"
  | "detached"
  | "previous-failed"
  | "lost"
  | "outdated"
  | "saved"
  | "reset";

/** The visible notice about saving; null when there is nothing to say. */
export type SyncNotice = { message: string; retryable: boolean } | null;

export const NO_SYNC_NOTICE: SyncNotice = null;

const texts = ptBR.csvImport.samples;
const FAILED: SyncNotice = { message: texts.syncFailed, retryable: true };
const FINAL: Record<Exclude<SyncNoticeEvent, "failed" | "saved" | "reset">, SyncNotice> = {
  "too-large": { message: texts.syncTooLarge, retryable: false },
  "not-found": { message: texts.syncDeleted, retryable: false },
  property: { message: texts.syncPropertyMissing, retryable: false },
  detached: { message: texts.syncDetached, retryable: false },
  "previous-failed": { message: texts.syncPreviousFailed, retryable: false },
  lost: { message: texts.syncLost, retryable: false },
  outdated: { message: texts.syncOutdated, retryable: false },
};

/**
 * The failure notice holds while the failure is the latest outcome: only a later successful save or
 * rewrite, or applying or discarding a sampling, takes it away (CA14). Moving between samples is no
 * outcome, so it never hides it. Only a plain failure offers a retry; the one about the previous
 * sampling is not undone by a save of the current one.
 */
export function syncNoticeAfter(current: SyncNotice, event: SyncNoticeEvent): SyncNotice {
  // A lost sampling is said once: another one taking the screen must not hide it.
  if (event === "reset") return current === FINAL.lost ? current : NO_SYNC_NOTICE;
  if (event === "saved") return current === FINAL["previous-failed"] || current === FINAL.lost ? current : NO_SYNC_NOTICE;
  if (event === "failed") return current?.retryable ? current : FAILED;
  return FINAL[event];
}
