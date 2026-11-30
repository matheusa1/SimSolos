import { describe, expect, it } from "vitest";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { NO_ANALYSIS_ERRORS } from "./analysis-errors-model";
import { INITIAL_OUTCOME, outcomeOf } from "./analysis-outcome-model";

const result = { soil: {} } as unknown as AnalysisResult;

describe("analysis outcome", () => {
  it("starts with no result and no history status", () => {
    expect(INITIAL_OUTCOME).toEqual({ fieldErrors: NO_ANALYSIS_ERRORS, result: null, historyStatus: null });
  });

  it.each(["saved", "failed", "skipped"] as const)("CA12: keeps the result with the history status %s", (history) => {
    expect(outcomeOf({ ok: true, result, history })).toEqual({ fieldErrors: NO_ANALYSIS_ERRORS, result, historyStatus: history });
  });

  it("CA10: a failed interpretation clears the result and has no history status", () => {
    const fieldErrors = { input: { phosphorus: ["inválido"] }, config: {} };
    expect(outcomeOf({ ok: false, fieldErrors })).toEqual({ fieldErrors, result: null, historyStatus: null });
  });
});
