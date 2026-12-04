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

  it("CA04: lists analyses and samplings together, in the page order", () => {
    const analysis = {
      kind: "analysis",
      id: "a1",
      name: "Talhão",
      sampleLabel: null,
      propertyName: null,
      lastInterpretedAt: new Date("2026-11-30T10:00:00Z"),
      summary: { clayPercent: 45, phosphorus: 4, potassium: 0.15, potassiumUnit: "cmolc/dm3", phCaCl2: 4.8, carbon: 18 },
    } as const;
    const sampling = { kind: "sampling", id: "s1", fileName: "a.csv", propertyName: null, sampleCount: 2, placedCount: 1, updatedAt: new Date("2026-12-01T10:00:00Z") } as const;
    const state = historyPageState({ ok: true, data: { items: [sampling, analysis], page: 1, totalPages: 1 } });
    expect(state.kind === "list" && state.items.map(({ kind, id }) => `${kind}:${id}`)).toEqual(["sampling:s1", "analysis:a1"]);
  });
});
