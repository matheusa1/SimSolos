"use client";

import { useState, type RefObject } from "react";
import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";

type ImportDeps = {
  hasSamples: boolean;
  apply: (samples: Sample[], linked: LinkedProperty | null, fileName: string | null) => void;
  /** The header "Importar CSV" button: where focus returns once the replace dialog closes. */
  importButtonRef: RefObject<HTMLButtonElement | null>;
};

type Incoming = { samples: Sample[]; linked: LinkedProperty | null; fileName: string | null };

/** Import dialog plus the replace confirmation shown when a sampling already exists. */
export function useSamplesImport({ hasSamples, apply, importButtonRef }: ImportDeps) {
  const [isOpen, setIsOpen] = useState(false);
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const onImport = (samples: Sample[], linked: LinkedProperty | null, fileName: string | null = null) => {
    if (hasSamples) setIncoming({ samples, linked, fileName });
    else apply(samples, linked, fileName);
  };
  const confirm = () => {
    if (incoming) apply(incoming.samples, incoming.linked, incoming.fileName);
    setIncoming(null);
  };
  const cancel = () => setIncoming(null);

  return {
    importDialog: { isOpen, setOpen: setIsOpen, onImport, buttonRef: importButtonRef },
    replaceDialog: { isOpen: incoming !== null, confirm, cancel, finalFocusRef: importButtonRef },
  };
}
