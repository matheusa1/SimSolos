import type { FieldMessages, MessageTarget } from "./error-messages";
import type { SubmitOutcome } from "./submit-outcome";

export type FocusTarget = Exclude<MessageTarget, "form">;

const DOCUMENT_ORDER: readonly FocusTarget[] = ["name", "municipality", "notes", "polygon"];

/** First field with an error, in the order the form shows them; it receives focus after a refusal. */
export function firstFocusTarget(messages: FieldMessages): FocusTarget | undefined {
  return DOCUMENT_ORDER.find((field) => messages[field] !== undefined);
}

/** The field to focus after a submission: only a refusal pointing at a field has one. */
export function outcomeFocusTarget(outcome: SubmitOutcome): FocusTarget | undefined {
  if (outcome.status !== "invalid") return undefined;
  return firstFocusTarget(outcome.messages);
}
