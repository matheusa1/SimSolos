import { describe, expect, it, vi } from "vitest";
import { MANUAL_SOURCE } from "./csv-import/model/sample-label";
import type { PreparedOverrides } from "@/components/interpretation-overrides/prepared-overrides";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { NO_ANALYSIS_ERRORS } from "./analysis-errors-model";
import { interpretWhileLatest } from "./interpretation-request";

const result = { soil: {} } as unknown as AnalysisResult;
const request = { input: { phosphorus: "8" }, config: { lime: {} }, sampleLabel: "P1", linked: null, source: MANUAL_SOURCE };
const prepared: PreparedOverrides = { overrides: { potassium: [1, 2, 3, 4] }, skipHistory: false, warning: null, expectedUserId: "u1" };

function deps(latest: () => boolean = () => true, ready: PreparedOverrides = prepared) {
  return {
    prepare: vi.fn(async () => ready),
    interpret: vi.fn(async () => ({ ok: true as const, result, history: "saved" as const })),
    isLatest: latest,
  };
}

describe("interpretWhileLatest", () => {
  it("CA18/CA20: sends the prepared bounds, the skip flag and the expected user", async () => {
    const d = deps();
    expect(await interpretWhileLatest(request, d)).toEqual({ fieldErrors: NO_ANALYSIS_ERRORS, result, historyStatus: "saved" });
    expect(d.interpret).toHaveBeenCalledWith(request, { overrides: prepared.overrides, skipHistory: false, expectedUserId: "u1" });
  });

  it("CA23: keeps the warning of the preparation with the result", async () => {
    const d = deps(() => true, { ...prepared, skipHistory: true, warning: "sessionUnknown", expectedUserId: null });
    expect(await interpretWhileLatest(request, d)).toMatchObject({ overridesWarning: "sessionUnknown" });
  });

  it("does not interpret when a newer request started while waiting for the bounds", async () => {
    const d = deps(() => false);
    expect(await interpretWhileLatest(request, d)).toBeNull();
    expect(d.interpret).not.toHaveBeenCalled();
  });

  it("discards a response that arrives after a newer request started", async () => {
    let calls = 0;
    const d = deps(() => ++calls === 1);
    expect(await interpretWhileLatest(request, d)).toBeNull();
    expect(d.interpret).toHaveBeenCalledTimes(1);
  });
});
