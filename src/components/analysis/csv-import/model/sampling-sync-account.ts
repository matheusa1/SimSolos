import type { AccountState } from "@/components/auth/model/account-state";
import type { Session } from "./sampling-sync-session";

function leave(session: Session): void {
  if (session.slot.get()) session.detached = true;
  session.generation += 1;
  session.open?.debounce.cancel();
  session.slot.discardAll();
}

/** Signing out or switching accounts stops the saving of what is on screen (CA13). */
export function setAccount(session: Session, account: AccountState["status"], userId: string | null): void {
  const previous = session.userId;
  session.account = account;
  if (account === "anonymous") {
    session.userId = null;
    return leave(session);
  }
  if (account !== "registered") return;
  if (previous !== null && previous !== userId) leave(session);
  session.userId = userId;
  session.slot.claim(userId);
  if (session.detached) session.deps.onNotice("detached");
}
