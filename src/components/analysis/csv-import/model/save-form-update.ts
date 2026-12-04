import { mutationFeedback } from "@/components/account-data/model/mutation-outcome";
import { allowsChanges, type Availability } from "@/components/account-data/model/source-switch";
import type { SaveResult } from "./saved-mappings-plan";
import type { SaveOutcome } from "./templates-account-changes";

/** Status of the "Salvar mapeamento" form. */
export type SaveStatus = "idle" | "empty" | "exists" | "saved";

const STATUS_OF: Record<SaveResult, SaveStatus> = { saved: "saved", exists: "exists", "empty-name": "empty" };

/** `status: null` keeps the current one; `failure` is the pt-BR reason a save did not reach the account. */
export type SaveFormUpdate = { status: SaveStatus | null; failure: string | null };

/** How the form follows a save; null for a repeated submit, which changes nothing. */
export function saveFormUpdate(outcome: SaveOutcome): SaveFormUpdate | null {
  if (outcome.ok) return { status: STATUS_OF[outcome.result], failure: null };
  const feedback = mutationFeedback(outcome);
  return feedback.kind === "failed" ? { status: null, failure: feedback.message } : null;
}

/** No save while the templates are loading or unavailable, nor while one is being saved. */
export function isTemplateSaveBlocked(availability: Availability, saving: boolean): boolean {
  return saving || !allowsChanges(availability);
}
