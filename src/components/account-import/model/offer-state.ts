import { createSnapshotCell, type SnapshotCell } from "@/components/account-data/model/snapshot-cell";
import type { ImportMemory } from "./import-memory";
import type { ImportData } from "./importable-items";
import { NOTHING_COPIED, type ImportedCounts, type ImportPort } from "./run-import";

export type OfferStep =
  | { kind: "question"; summary: string; importing: boolean; failure: string | null }
  | { kind: "imported"; message: string };

/** A closed dialog may keep its last step, shown while it fades out. */
export type ImportOfferView = { open: boolean; step: OfferStep | null };

export const HIDDEN_OFFER: ImportOfferView = { open: false, step: null };

export type OfferDependencies = {
  port: ImportPort;
  /** Sanitized data of this browser; only read. */
  readBrowser: () => ImportData;
  memory: ImportMemory;
  /** The account may have changed: whoever shows its data must load it again. */
  onImported: () => void;
  importTimeoutMs: number;
};

/** What belongs to the account on screen; a new one is created each time the account changes. */
export type Selection = {
  userId: string | null;
  evaluated: boolean;
  offer: ImportData | null;
  /** Copied by the attempts so far, and whether one of them failed. */
  copied: ImportedCounts;
  failed: boolean;
};

export type OfferState = {
  view: SnapshotCell<ImportOfferView>;
  selection: Selection;
  /** Accounts whose question was closed without an answer on this page. */
  dismissed: Set<string>;
  dependencies: OfferDependencies;
};

export const selectionOf = (userId: string | null): Selection => ({
  userId,
  evaluated: false,
  offer: null,
  copied: NOTHING_COPIED,
  failed: false,
});

export const createOfferState = (dependencies: OfferDependencies): OfferState => ({
  view: createSnapshotCell(HIDDEN_OFFER),
  selection: selectionOf(null),
  dismissed: new Set(),
  dependencies,
});

/** The question on screen and waiting for an answer, if any. */
export function openQuestion({ view, selection }: OfferState) {
  const { open, step } = view.get();
  const { userId, offer } = selection;
  if (!open || step?.kind !== "question" || step.importing || userId === null || offer === null) return null;
  return { step, userId, offer };
}

export const close = ({ view }: OfferState): void => view.set({ ...view.get(), open: false });
