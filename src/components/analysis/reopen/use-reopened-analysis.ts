"use client";

import { useState } from "react";
import type { Outcome } from "../analysis-outcome-model";
import { reopenedNotice } from "./notice-model";
import type { AnalysisViewInitial } from "./view-state";

/**
 * The saved analysis open on the screen, until the form is cleared or replaced. The starting state
 * is kept from the first render, so a later server render does not change what it compares with.
 */
export function useReopenedAnalysis(initial: AnalysisViewInitial, outcome: Outcome, onClose: () => void) {
  const [start] = useState(initial);
  const [isOpen, setIsOpen] = useState(true);

  return {
    notice: isOpen ? reopenedNotice(start, outcome) : null,
    close: () => {
      setIsOpen(false);
      onClose();
    },
  };
}
