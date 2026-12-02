import type { AnalysisPageState } from "./page-state";

/** What a server render brings: the analysis param of the address and the state resolved for it. */
export type ScreenRender = { address: string | null; state: AnalysisPageState };

/** The screen the browser shows, which may outlive later server renders of its address. */
export type HeldScreen = ScreenRender & {
  /** Changes when another screen takes over, so that its view state is reset. */
  generation: number;
  /** The last server state looked at, taken or not. */
  seen: AnalysisPageState;
};

/** The `analysis` search param as one comparable value; null on the plain address. */
export function analysisAddress(raw: string | string[] | undefined): string | null {
  if (raw === undefined) return null;
  return typeof raw === "string" ? raw : JSON.stringify(raw);
}

export function holdScreen({ address, state }: ScreenRender): HeldScreen {
  return { address, state, generation: 0, seen: state };
}

/** Screens with the report form, where the user may have typed and interpreted. */
function hasForm({ kind }: AnalysisPageState): boolean {
  return kind === "blank" || kind === "reopened" || kind === "unavailable";
}

/**
 * A Server Action that changes a cookie (e.g. clearing a revoked session) renders the page of the
 * current address again; that must not take the form and the result away. Only another address
 * replaces an open screen.
 */
export function nextScreen(held: HeldScreen, { address, state }: ScreenRender): HeldScreen {
  if (state === held.seen) return held;
  if (address === held.address && hasForm(held.state)) return { ...held, seen: state };
  return { address, state, generation: held.generation + 1, seen: state };
}

export function canReleaseAddress({ address, state }: HeldScreen): boolean {
  return state.kind === "reopened" && address !== null;
}

/** The saved analysis was closed: the same screen now belongs to the plain address. */
export function releaseAddress(held: HeldScreen): HeldScreen {
  return canReleaseAddress(held) ? { ...held, address: null } : held;
}
