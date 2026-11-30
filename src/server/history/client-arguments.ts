import { AccountError } from "@/server/account";
import { isAnalysisId, normalizeAnalysisName } from "./fields";

/** An id from the client; a malformed one is "notFound", like any missing or foreign item (CA18). */
export function requireAnalysisId(raw: unknown): string {
  if (!isAnalysisId(raw)) throw new AccountError("notFound");
  return raw;
}

/** A name from the client: trimmed, blank erases it, anything else invalid (CA16). */
export function requireAnalysisName(raw: unknown): string | null {
  const name = normalizeAnalysisName(raw);
  if (!name.ok) throw new AccountError("invalid");
  return name.value;
}

const PAGE_PATTERN = /^\d+$/;

/** History page from a search param; anything unreadable is the first page (listing clamps it). */
export function pageFromParam(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string" && PAGE_PATTERN.test(raw.trim())) return Number(raw.trim());
  return 1;
}
