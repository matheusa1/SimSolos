import { describe, expect, it, vi } from "vitest";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { historyEntry, rawOverrides } from "@/server/history/testing/fixtures";
import type { SavedAnalysis } from "@/server/history/types";
import { NO_ANALYSIS_ERRORS } from "../analysis-errors-model";
import { sampleLabelOf } from "../csv-import/model/sample-label";
import { analysisPageState } from "./page-state";

const ID = "0b8f1d0e-8f0a-4a43-9b0f-1f6f4a1c2d3e";

function savedAnalysis(changes: Partial<SavedAnalysis> = {}): SavedAnalysis {
  const { input, config, overrides } = historyEntry({ overrides: rawOverrides });
  return {
    id: ID,
    name: "Talhão norte",
    sampleLabel: "Amostra 1",
    propertyName: null,
    location: null,
    rulesVersion: RULES_VERSION,
    lastInterpretedAt: new Date("2026-11-20T13:45:00.000Z"),
    input,
    config,
    overrides,
    ...changes,
  };
}

const loading = (saved: SavedAnalysis) => async () => ({ ok: true as const, data: saved });

async function reopened(changes: Partial<SavedAnalysis> = {}) {
  const state = await analysisPageState(ID, loading(savedAnalysis(changes)));
  if (state.kind !== "reopened") throw new Error(`unexpected state ${state.kind}`);
  return state;
}

describe("analysisPageState", () => {
  it("CA23: without the address parameter nothing is loaded, so no session is read", async () => {
    const load = vi.fn();
    expect(await analysisPageState(undefined, load)).toEqual({ kind: "blank" });
    expect(load).not.toHaveBeenCalled();
  });

  it.each(["", "abc", ["a", "b"]])("CA18: hands the untrusted parameter %j to the loader", async (raw) => {
    const load = vi.fn(async () => ({ ok: false as const, reason: "notFound" as const }));
    expect(await analysisPageState(raw, load)).toEqual({ kind: "notFound" });
    expect(load).toHaveBeenCalledWith(raw);
  });

  it.each([
    ["notFound", "notFound"],
    ["invalid", "notFound"],
    ["unauthenticated", "invite"],
    ["unavailable", "unavailable"],
  ] as const)("CA18/CA23: a %s failure shows only the %s state, with no data", async (reason, kind) => {
    expect(await analysisPageState(ID, async () => ({ ok: false, reason }))).toEqual({ kind });
  });

  it("CA14: refills the screen and identifies the open analysis", async () => {
    const state = await reopened();
    expect(state.id).toBe(ID);
    expect(state.initial.values.phosphorus).toBe("8");
    expect(state.initial.config.phosphorus.productId).toBe("tripleSuperphosphate");
    expect(state.initial.reopened).toEqual({
      title: "Talhão norte",
      sampleText: "Amostra: Amostra 1",
      interpretedAt: "2026-11-20T13:45:00.000Z",
      rulesOutdated: false,
    });
  });

  it("CA14: shows the recalculated result without a saving notice", async () => {
    const { outcome } = (await reopened()).initial;
    expect(outcome.result).not.toBeNull();
    expect(outcome.fieldErrors).toEqual(NO_ANALYSIS_ERRORS);
    expect(outcome.historyStatus).toBeNull();
  });

  it("CA14: recalculates with the bounds saved with the analysis", async () => {
    const custom = (await reopened()).initial.outcome.result;
    const standard = (await reopened({ overrides: {} })).initial.outcome.result;
    expect(custom?.customizedAttributes.length).toBeGreaterThan(0);
    expect(standard?.customizedAttributes).toEqual([]);
  });

  it("CA11: carries the saved sample label to the next interpretation", async () => {
    expect(sampleLabelOf((await reopened()).initial.source)).toBe("Amostra 1");
    expect(sampleLabelOf((await reopened({ sampleLabel: null })).initial.source)).toBeUndefined();
  });

  it("CA15: flags an analysis interpreted with other rules", async () => {
    expect((await reopened({ rulesVersion: "2025-01-01.1" })).initial.reopened?.rulesOutdated).toBe(true);
  });

  it("CA15: drops saved bounds that no longer apply and still recalculates", async () => {
    const overrides = { "removed-rule": [1, 2], potassium: [0.5, 0.1], ...{ "ph-cacl2": rawOverrides["ph-cacl2"] } };
    const { outcome } = (await reopened({ overrides, rulesVersion: "2025-01-01.1" })).initial;
    expect(outcome.result).not.toBeNull();
    expect(outcome.fieldErrors).toEqual(NO_ANALYSIS_ERRORS);
  });

  it("CA14: keeps the form filled, with field errors, when the saved data can no longer be interpreted", async () => {
    const { config } = savedAnalysis();
    const removed = { ...config, lime: { ...config.lime, productId: "discontinuedLime" } };
    const { initial } = await reopened({ config: removed });
    expect(initial.outcome.result).toBeNull();
    expect(initial.outcome.fieldErrors.config["lime.productId"]).toHaveLength(1);
    expect(initial.outcome.historyStatus).toBeNull();
    expect(initial.config.lime.productId).toBe("discontinuedLime");
    expect(initial.values.phosphorus).toBe("8");
  });
});
