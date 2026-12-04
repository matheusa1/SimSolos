import type { MessageTarget } from "./error-messages";
import type { SubmitOutcome } from "./submit-outcome";

/** Editing a field retires its error, so it is not read again once fixed; other outcomes stay. */
export function clearFieldError(outcome: SubmitOutcome | undefined, field: MessageTarget): SubmitOutcome | undefined {
  if (outcome?.status !== "invalid" || outcome.messages[field] === undefined) return outcome;
  const messages = { ...outcome.messages };
  delete messages[field];
  return { status: "invalid", messages };
}
