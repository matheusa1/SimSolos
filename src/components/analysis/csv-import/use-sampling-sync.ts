"use client";

import { useEffect, useState } from "react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { getSamplingAction, saveSamplingAction, updateSamplingAction } from "@/server/sampling/actions";
import { tabRegistry } from "./model/sampling-queue-registry";
import { NO_SYNC_NOTICE, syncNoticeAfter, type SyncNoticeEvent } from "./model/sampling-sync-notice";
import { createSamplingSession } from "./model/sampling-sync-session";

export type { ApplyOrigin } from "./model/sampling-sync-session";

type Session = ReturnType<typeof createSamplingSession>;

/** A pending edit is sent when the browser tab is hidden or left, and when the screen goes away. */
function useFlushOnLeave(session: Session): void {
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") session.flush();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", session.flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", session.flush);
      session.flush();
    };
  }, [session]);
}

/** Leaving the page with something unsaved asks for confirmation, and sends what is waiting. */
function useWarnUnsaved(session: Session): void {
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!session.hasUnsaved()) return;
      session.flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [session]);
}

/** The visible notice about saving and the sampling's name, plus the session that feeds them. */
function useSamplingSession() {
  const [notice, setNotice] = useState(NO_SYNC_NOTICE);
  const [samplingName, setSamplingName] = useState<string | null>(null);
  const [session] = useState(() =>
    createSamplingSession({
      save: (entry, userId) => saveSamplingAction(entry, userId),
      update: (id, saved, userId) => updateSamplingAction(id, saved, userId),
      // A failure only shows a notice and never blocks the screen (CA14).
      onNotice: (event: SyncNoticeEvent) => setNotice((current) => syncNoticeAfter(current, event)),
      onName: setSamplingName,
      registry: tabRegistry,
    }),
  );
  return { session, syncNotice: notice, samplingName };
}

/** Tells the session who is connected, so nothing is sent as someone else. */
function useBoundAccount(session: Session) {
  const state = useAccountState();
  const account = state.status;
  const userId = state.status === "registered" ? state.userId : null;
  useEffect(() => session.setAccount(account, userId), [session, account, userId]);
  return account;
}

/**
 * Saves the sampling of a signed-in user (CA07); a visitor triggers no call at all (CA13).
 * The only place the client binds the sampling Server Actions.
 */
export function useSamplingSync() {
  const { session, syncNotice, samplingName } = useSamplingSession();
  const account = useBoundAccount(session);
  useFlushOnLeave(session);
  useWarnUnsaved(session);
  return {
    openSampling: session.open,
    createManualSampling: session.createManual,
    trackSampling: session.track,
    renameSampling: session.rename,
    closeSampling: session.close,
    retrySync: session.retry,
    openSamplingId: session.currentId,
    reloadSampling: (id: string) => session.reload(id, getSamplingAction),
    samplingName,
    syncNotice,
    accountReady: account !== "loading",
  };
}
