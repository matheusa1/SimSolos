import type { SamplingDocument } from "@/server/sampling/types";
import { documentKey } from "./sampling-sync-snapshot";

type Debounce = {
  sentKey: string;
  pending: { document: SamplingDocument; key: string; timer: ReturnType<typeof setTimeout> } | null;
  send: (document: SamplingDocument) => void;
  delayMs: number;
};

function cancel(debounce: Debounce): void {
  if (debounce.pending) clearTimeout(debounce.pending.timer);
  debounce.pending = null;
}

function flush(debounce: Debounce): void {
  if (!debounce.pending) return;
  const { document, key } = debounce.pending;
  cancel(debounce);
  debounce.sentKey = key;
  debounce.send(document);
}

function schedule(debounce: Debounce, document: SamplingDocument): void {
  const key = documentKey(document);
  if (key === debounce.pending?.key) return;
  cancel(debounce);
  if (key === debounce.sentKey) return;
  debounce.pending = { document, key, timer: setTimeout(() => flush(debounce), debounce.delayMs) };
}

/**
 * Holds the latest change of one sampling for a short delay before sending it. The document is
 * captured when the change happens, so it can never reach another sampling.
 */
export function createDocumentDebounce(initial: SamplingDocument, send: Debounce["send"], delayMs: number) {
  const debounce: Debounce = { sentKey: documentKey(initial), pending: null, send, delayMs };
  return {
    schedule: (document: SamplingDocument) => schedule(debounce, document),
    flush: () => flush(debounce),
    cancel: () => cancel(debounce),
    isPending: () => debounce.pending !== null,
  };
}
