import { describe, expect, it } from "vitest";
import { historyPageState } from "./page-state";

describe("history page state", () => {
  it("CA02: invites a visitor without account, with no analysis", () => {
    expect(historyPageState({ ok: false, reason: "unauthenticated" })).toEqual({ kind: "invite" });
  });

  it.each(["unavailable", "invalid", "notFound"] as const)("CA23: reports %s as unavailability", (reason) => {
    expect(historyPageState({ ok: false, reason })).toEqual({ kind: "unavailable" });
  });

  it("CA13: lists the item views of the page, including an empty one", () => {
    const state = historyPageState({ ok: true, data: { items: [], page: 1, totalPages: 1 } });
    expect(state).toEqual({ kind: "list", items: [], page: 1, totalPages: 1 });
  });
});
