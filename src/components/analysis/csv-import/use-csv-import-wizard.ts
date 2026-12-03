"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { CsvDelimiter } from "./model/csv-delimiter";
import { readCsvFile } from "./model/csv-index";
import type { MappingElement, MappingUnit } from "./model/mapping-types";
import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";
import type { SavedMapping } from "./model/saved-mappings";
import {
  applySaved,
  changeDelimiter,
  initialWizardState,
  loadFile,
  setElementColumn,
  setElementUnit,
  type WizardState,
} from "./model/wizard-state";
import { canGoNext, goBack, goNext } from "./model/wizard-state-nav";
import { canImport } from "./model/wizard-state-derived";
import { usePropertyLink } from "./use-property-link";
import { useSavedMappings } from "./use-saved-mappings";

type SetState = Dispatch<SetStateAction<WizardState>>;

function stateActions(setState: SetState) {
  return {
    next: () => setState(goNext),
    back: () => setState(goBack),
    setDelimiter: (delimiter: CsvDelimiter) => setState((s) => changeDelimiter(s, delimiter)),
    setColumn: (element: MappingElement, header: string | null) =>
      setState((s) => setElementColumn(s, element, header)),
    setUnit: (element: MappingElement, unit: MappingUnit) => setState((s) => setElementUnit(s, element, unit)),
    applySaved: (mapping: SavedMapping) => setState((s) => applySaved(s, mapping)),
  };
}

/** Reads files one at a time: only the latest read counts, and nothing lands after unmount. */
function useFileReader(setState: SetState) {
  const latestRead = useRef(0);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const reads = latestRead;
    return () => {
      reads.current += 1;
    };
  }, []);

  const chooseFile = useCallback(
    async (file: File) => {
      const id = ++latestRead.current;
      setReading(true);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (id !== latestRead.current) return;
      setState((current) => loadFile(current, file.name, readCsvFile({ fileName: file.name, bytes })));
      setReading(false);
    },
    [setState],
  );
  return { reading, chooseFile };
}

type Options = {
  onImport: (samples: Sample[], linked: LinkedProperty | null, fileName: string | null) => void;
  onClose: () => void;
};

/** Glue only: keeps the wizard state, reads the file and delegates every rule to the pure model. */
export function useCsvImportWizard({ onImport, onClose }: Options) {
  const [state, setState] = useState(initialWizardState);
  const saved = useSavedMappings();
  const propertyLink = usePropertyLink();
  const actions = useMemo(() => stateActions(setState), []);
  const { reading, chooseFile } = useFileReader(setState);

  /** Closing on the final step delivers the samples exactly once; elsewhere it only cancels. */
  const close = useCallback(() => {
    if (canImport(state)) onImport(state.samples, propertyLink.link.state.linked, state.file?.name ?? null);
    onClose();
  }, [state, propertyLink.link.state.linked, onImport, onClose]);

  return { ...actions, state, saved, propertyLink, canNext: !reading && canGoNext(state), chooseFile, close };
}

export type CsvImportWizard = ReturnType<typeof useCsvImportWizard>;
