"use client";

import { useState, type RefObject } from "react";
import type { Sample } from "./model/sample-types";

type ImportDeps = {
  hasSamples: boolean;
  apply: (samples: Sample[]) => void;
  /** The header "Importar CSV" button: where focus returns once the replace dialog closes. */
  importButtonRef: RefObject<HTMLButtonElement | null>;
};

/** Import dialog plus the replace confirmation shown when a sampling already exists. */
export function useSamplesImport({ hasSamples, apply, importButtonRef }: ImportDeps) {
  const [isOpen, setIsOpen] = useState(false);
  const [incoming, setIncoming] = useState<Sample[] | null>(null);

  const onImport = (samples: Sample[]) => {
    if (hasSamples) setIncoming(samples);
    else apply(samples);
  };
  const confirm = () => {
    if (incoming) apply(incoming);
    setIncoming(null);
  };
  const cancel = () => setIncoming(null);

  return {
    importDialog: { isOpen, setOpen: setIsOpen, onImport, buttonRef: importButtonRef },
    replaceDialog: { isOpen: incoming !== null, confirm, cancel, finalFocusRef: importButtonRef },
  };
}
