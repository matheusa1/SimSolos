import type { HistoryPageState } from "./page-state";

export type HistoryLoad = {
  phase: "idle" | "loading" | "ready" | "error";
  page: number;
  content: HistoryPageState | null;
};

export type LoadHistoryPage = (page: number) => Promise<HistoryPageState>;

/** Every opening loads again from page 1 and forgets what was shown (CA03, CA04). */
export function openLoad(): HistoryLoad {
  return { phase: "loading", page: 1, content: null };
}

/** Loads another page keeping the content on screen until it arrives. */
export function reloadFrom(load: HistoryLoad, page: number): HistoryLoad {
  return { phase: "loading", page, content: load.content };
}

export function loaded(state: HistoryPageState): HistoryLoad {
  return { phase: "ready", page: state.kind === "list" ? state.page : 1, content: state };
}

export function failed(load: HistoryLoad): HistoryLoad {
  return { ...load, phase: "error" };
}

export function closeLoad(): HistoryLoad {
  return { phase: "idle", page: 1, content: null };
}

/** The state of the page, or null when the request fails; no detail leaves here. */
export async function fetchPage(load: LoadHistoryPage, page: number): Promise<HistoryPageState | null> {
  try {
    return await load(page);
  } catch {
    return null;
  }
}
