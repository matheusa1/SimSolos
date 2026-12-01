import { describe, expect, it, vi } from "vitest";
import { closeLoad, failed, fetchPage, loaded, openLoad, reloadFrom, type HistoryLoad } from "./history-load";
import type { HistoryPageState } from "./page-state";

const list = (page: number): HistoryPageState => ({ kind: "list", items: [], page, totalPages: 3 });

describe("history drawer load", () => {
  it("CA03: opening starts loading page 1 and drops what was shown before", () => {
    expect(openLoad()).toEqual({ phase: "loading", page: 1, content: null });
  });

  it("reloading keeps the previous content so the list does not flash", () => {
    const ready = loaded(list(2));
    expect(reloadFrom(ready, 3)).toEqual({ phase: "loading", page: 3, content: list(2) });
  });

  it("loaded uses the page the server returned", () => {
    expect(loaded(list(2))).toEqual({ phase: "ready", page: 2, content: list(2) });
  });

  it.each([{ kind: "invite" }, { kind: "unavailable" }] as const)("loaded %j goes back to page 1", (state) => {
    expect(loaded(state)).toEqual({ phase: "ready", page: 1, content: state });
  });

  it("failed keeps the page and the content", () => {
    const load: HistoryLoad = reloadFrom(loaded(list(2)), 3);
    expect(failed(load)).toEqual({ phase: "error", page: 3, content: list(2) });
  });

  it("CA04: closing and opening again returns to page 1", () => {
    const closed = closeLoad();
    expect(closed).toEqual({ phase: "idle", page: 1, content: null });
    expect(openLoad().page).toBe(1);
  });

  it("fetchPage returns the state the action answered", async () => {
    const action = vi.fn().mockResolvedValue(list(2));
    expect(await fetchPage(action, 2)).toEqual(list(2));
    expect(action).toHaveBeenCalledWith(2);
  });

  it("fetchPage turns a thrown action into null", async () => {
    expect(await fetchPage(() => Promise.reject(new Error("network")), 1)).toBeNull();
  });
});
