"use client";

import { useMemo, useRef, useState } from "react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { interpolationTarget } from "./model/interpolation-target";
import type { SamplesView } from "../use-samples-view";

/** Glue only: whether the button shows (model), and the open/close of the dialog with focus back on the button. */
export function useInterpolationButton(samples: SamplesView) {
  const account = useAccountState();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const registered = account.status === "registered";
  // Memoized: the dialog keys its computation on `target.positioned`, which must not change on every render.
  const target = useMemo(
    () => interpolationTarget(registered, samples.linkedProperty, samples.state),
    [registered, samples.linkedProperty, samples.state],
  );
  const openDialog = () => setOpen(target?.enabled === true);
  // The ref travels apart: React's lint rules forbid reading it while rendering.
  return { target, open, openDialog, close: () => setOpen(false), buttonRef };
}
