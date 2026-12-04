import type { SignOutOutcome } from "./sign-out";

/** The anonymous bootstrap, as seen by the flows that replace the session. */
export type BootstrapGate = { hold(): () => void; settled(): Promise<void> };

/** Runs a session change with the bootstrap held; it stays held only when `replaced` says so. */
async function whileHeld<Outcome>(
  gate: Pick<BootstrapGate, "hold">,
  change: () => Promise<Outcome>,
  replaced: (outcome: Outcome) => boolean,
): Promise<Outcome> {
  const release = gate.hold();
  let keepHeld = false;
  try {
    const outcome = await change();
    keepHeld = replaced(outcome);
    return outcome;
  } finally {
    if (!keepHeld) release();
  }
}

/**
 * An anonymous sign-in in flight would overwrite the account cookie if it answered last, so it is
 * awaited first and no other one starts. Released only when the sign-in does not succeed.
 */
export function signInHoldingBootstrap<Outcome extends { status: string }>(
  gate: BootstrapGate,
  signIn: () => Promise<Outcome>,
): Promise<Outcome> {
  const signInOnceSettled = async () => {
    await gate.settled();
    return signIn();
  };
  return whileHeld(gate, signInOnceSettled, (outcome) => outcome.status === "signedIn");
}

/** CA08: leaves the page once signed out, still held so only the next page creates a session. */
export function signOutAndLeave(
  gate: Pick<BootstrapGate, "hold">,
  signOut: () => Promise<SignOutOutcome>,
  leave: () => void,
): Promise<SignOutOutcome> {
  const signOutThenLeave = async () => {
    const outcome = await signOut();
    if (outcome.status === "signedOut") leave();
    return outcome;
  };
  return whileHeld(gate, signOutThenLeave, (outcome) => outcome.status === "signedOut");
}
