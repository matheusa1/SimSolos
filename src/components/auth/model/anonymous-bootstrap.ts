import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { SessionSnapshot } from "./session-snapshot";

/** Pages reached from an e-mailed link, where a new session could get in the way of the flow. */
const BLOCKED_PATHS: readonly string[] = [AUTH_ROUTES.confirmEmail, AUTH_ROUTES.resetPassword];

export function shouldCreateAnonymousSession(session: SessionSnapshot, pathname: string): boolean {
  if (session.isPending || session.isRefetching || session.error) return false;
  return session.data === null && !BLOCKED_PATHS.includes(pathname);
}

async function ignoringFailure(signIn: () => Promise<unknown>): Promise<void> {
  try {
    await signIn();
  } catch {
    // The app works without a session (CA01).
  }
}

/** Suspends new sign-ins while any hold is open; the last release calls `onFree`. */
function createHolds(onFree: () => void) {
  let open = 0;
  return {
    isHeld: () => open > 0,
    hold: (): (() => void) => {
      open += 1;
      return () => {
        open -= 1;
        if (open === 0) onFree();
      };
    },
  };
}

/**
 * One attempt per absence of a session: it is only re-armed after a session is seen, so a failed
 * sign-in (or one whose cookie is not kept) is never retried in a loop (CA23).
 */
export function createAnonymousBootstrap(signInAnonymously: () => Promise<unknown>) {
  let attempted = false;
  let inFlight = Promise.resolve();
  let latest: { session: SessionSnapshot; pathname: string } | undefined;
  const holds = createHolds(() => latest && sync(latest.session, latest.pathname));
  function sync(session: SessionSnapshot, pathname: string): void {
    latest = { session, pathname };
    if (session.data) attempted = false;
    if (holds.isHeld() || attempted || !shouldCreateAnonymousSession(session, pathname)) return;
    attempted = true;
    inFlight = ignoringFailure(signInAnonymously);
  }
  /** Resolves once no anonymous sign-in is in flight, so its cookie cannot arrive any later. */
  const settled = () => inFlight;
  return { sync, hold: holds.hold, settled };
}
