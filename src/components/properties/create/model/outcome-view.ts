import type { FieldMessages } from "./error-messages";
import type { SubmitOutcome } from "./submit-outcome";

/** Field messages to show; only a refusal has any. */
export function outcomeMessages(outcome: SubmitOutcome | undefined): FieldMessages {
  if (outcome?.status !== "invalid") return {};
  return outcome.messages;
}

/** Text of the alert for a refusal of the whole save; field refusals show beside their fields. */
export function alertMessage(outcome: SubmitOutcome | undefined): string | undefined {
  if (outcome?.status === "invalid") return outcome.messages.form;
  if (outcome?.status === "failed" || outcome?.status === "needsSignIn") return outcome.message;
  return undefined;
}
