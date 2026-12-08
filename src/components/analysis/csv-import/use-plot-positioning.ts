"use client";

import { useRef, useState } from "react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { plotTarget } from "./model/plot-positioning";
import type { SamplesView } from "./use-samples-view";

/** Glue only: whether the button shows (model), and the open/close of the dialog with focus back on the button. */
export function usePlotPositioning(samples: SamplesView) {
  const account = useAccountState();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const target = plotTarget(account.status === "registered", samples.linkedProperty, samples.state);
  // The dialog reads the samples themselves, so what is typed goes into the selected one first (CA12).
  const openDialog = () => {
    samples.persistForm();
    setOpen(true);
  };
  const plot = { target, open, openDialog, close: () => setOpen(false), confirm: samples.confirmPlot };
  // The ref travels apart: React's lint rules forbid reading it while rendering.
  return { plot, buttonRef };
}
