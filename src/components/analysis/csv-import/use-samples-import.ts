"use client";

import { useState, type RefObject } from "react";
import type { LinkedProperty } from "./model/property-link";
import { replaceDescription } from "./model/samples-actions";
import type { Sample } from "./model/sample-types";

type ImportDeps = {
  hasSamples: boolean;
  apply: (samples: Sample[], linked: LinkedProperty | null, fileName: string | null) => void;
  /** The header "Importar CSV" button: where focus returns once the replace dialog closes. */
  importButtonRef: RefObject<HTMLButtonElement | null>;
  /** Whether replacing the current sampling loses nothing: it is saved in the history. */
  currentStaysSaved: () => boolean;
};

type Incoming = { samples: Sample[]; linked: LinkedProperty | null; fileName: string | null };

/** The sampling waiting for the replace confirmation, and what the question says. */
function useReplaceConfirm({ apply, currentStaysSaved }: ImportDeps) {
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [description, setDescription] = useState(() => replaceDescription(false));
  const ask = (next: Incoming) => {
    // Read when asked: what is saved is not render data.
    setDescription(replaceDescription(currentStaysSaved()));
    setIncoming(next);
  };
  const confirm = () => {
    if (incoming) apply(incoming.samples, incoming.linked, incoming.fileName);
    setIncoming(null);
  };
  return { ask, dialog: { isOpen: incoming !== null, confirm, cancel: () => setIncoming(null), description } };
}

/** Import dialog plus the replace confirmation shown when a sampling already exists. */
export function useSamplesImport(deps: ImportDeps) {
  const { hasSamples, apply, importButtonRef } = deps;
  const [isOpen, setIsOpen] = useState(false);
  const replace = useReplaceConfirm(deps);

  const onImport = (samples: Sample[], linked: LinkedProperty | null, fileName: string | null = null) => {
    if (hasSamples) replace.ask({ samples, linked, fileName });
    else apply(samples, linked, fileName);
  };

  return {
    importDialog: { isOpen, setOpen: setIsOpen, onImport, buttonRef: importButtonRef },
    replaceDialog: { ...replace.dialog, finalFocusRef: importButtonRef },
  };
}
