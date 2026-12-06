import type { SavedSample, SavedSampling } from "@/server/sampling/get-sampling";
import type { SamplingDocument, SamplingSampleEntry, SamplingWriteResult } from "@/server/sampling/types";

/** Rewrites sent and not confirmed since the last confirmed one, any of which the server may hold. */
export type SentWrites = string[];

const MAX_SENT = 20;

/** One sample as reading it back reports it: trimmed name and value keys in any order (jsonb). */
function canonicalSample({ clientId, name, status, origin, values, calculated, location }: SamplingSampleEntry) {
  const sorted = Object.entries(values).sort(([a], [b]) => a.localeCompare(b));
  const point = location && [location.lng, location.lat];
  return [clientId, name.trim(), status, origin, sorted, calculated, point];
}

function documentFingerprint({ name, propertyId, samples }: SamplingDocument): string {
  return JSON.stringify([name.trim(), propertyId, samples.map(canonicalSample)]);
}

const byPosition = (samples: SavedSample[]) => [...samples].sort((a, b) => a.position - b.position);

/** Whether what the server holds is one of these writes, whose response was lost. */
export function wasSentByUs(sent: SentWrites, saved: SavedSampling): boolean {
  return sent.includes(documentFingerprint({ ...saved, samples: byPosition(saved.samples) }));
}

/** The oldest is kept when trimming: after it the connection was likely gone. */
function remember(sent: SentWrites, fingerprint: string): void {
  if (sent.includes(fingerprint)) return;
  sent.push(fingerprint);
  if (sent.length > MAX_SENT) sent.splice(1, 1);
}

const forget = (sent: SentWrites, fingerprint: string) => {
  const index = sent.indexOf(fingerprint);
  if (index >= 0) sent.splice(index, 1);
};

/** A rejected call or "unavailable" leaves it unknown whether the server wrote it. */
export function trackWrite<T>(sent: SentWrites, document: SamplingDocument, call: Promise<SamplingWriteResult<T>>) {
  const fingerprint = documentFingerprint(document);
  remember(sent, fingerprint);
  void call.then(
    (result) => {
      if (result.ok) sent.length = 0;
      else if (result.reason !== "unavailable") forget(sent, fingerprint);
    },
    () => undefined,
  );
  return call;
}
