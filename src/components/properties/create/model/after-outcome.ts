import { outcomeFocusTarget, type FocusTarget } from "./focus-target";
import type { Destination } from "./destination";
import type { SubmitOutcome } from "./submit-outcome";

export type AfterOutcome = { focus?: FocusTarget; navigateTo?: string; release: boolean };

/**
 * What to do once a submission ends. After a save that navigates the form stays locked until the
 * page changes, so it cannot be sent twice; every other outcome releases it to try again.
 */
export function planAfterOutcome(outcome: SubmitOutcome, destination: Destination): AfterOutcome {
  if (outcome.status === "created" && destination.kind === "navigate") return { navigateTo: destination.href, release: false };
  const focus = outcomeFocusTarget(outcome);
  if (focus) return { focus, release: true };
  return { release: true };
}
