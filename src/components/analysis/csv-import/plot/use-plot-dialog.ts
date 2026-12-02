"use client";

import { useState } from "react";
import type { PlotDraft } from "@/components/analysis/csv-import/model/plot-draft";
import type { LinkedProperty } from "@/components/analysis/csv-import/model/property-link";
import type { SamplesState } from "@/components/analysis/csv-import/model/samples-state";
import { openSession, trayItems } from "./model/plot-session";
import { plotActions } from "./plot-actions";
import { usePropertyRing } from "./use-property-ring";

type Props = {
  state: SamplesState;
  linked: LinkedProperty;
  onConfirm: (draft: PlotDraft) => void;
  onClose: () => void;
};

/**
 * Thin glue; every decision lives in the pure session functions. Mount it only while the dialog is open:
 * each opening starts from the saved positions and reloads the property.
 */
export function usePlotDialog({ state, linked, onConfirm, onClose }: Props) {
  const [session, setSession] = useState(() => openSession(state));
  const retry = usePropertyRing(linked.id, setSession);
  const confirm = () => {
    onConfirm(session.draft);
    onClose();
  };
  return { session, tray: trayItems(state, session), ...plotActions(setSession), retry, confirm, cancel: onClose };
}
