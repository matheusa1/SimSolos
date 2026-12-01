import { describe, expect, it } from "vitest";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { ptBR } from "@/i18n/pt-BR";
import { NO_ANALYSIS_ERRORS } from "./analysis-errors-model";
import { errorFocusTarget, INITIAL_OUTCOME, outcomeOf, overridesWarningText, resultView } from "./analysis-outcome-model";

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

  it("CA23: keeps the warning that the account customizations could not be used with the result", () => {
    const outcome = outcomeOf({ ok: true, result, history: "failed" }, "accountUnavailable");
    expect(outcome).toEqual({ fieldErrors: NO_ANALYSIS_ERRORS, result, historyStatus: "failed", overridesWarning: "accountUnavailable" });
    expect(overridesWarningText(outcome)).toBe(ptBR.accountData.interpretationWithoutAccountOverrides);
  });

  it("CA23: warns that an interpretation with an unverified session used this browser's bounds and was not saved", () => {
    const outcome = outcomeOf({ ok: true, result, history: "failed" }, "sessionUnknown");
    expect(overridesWarningText(outcome)).toBe(ptBR.accountData.interpretationWithUnverifiedSession);
  });

  it("has no customization warning by default or without a result", () => {
    expect(overridesWarningText(outcomeOf({ ok: true, result, history: "saved" }))).toBeNull();
    const fieldErrors = { input: { phosphorus: ["inválido"] }, config: {} };
    expect(overridesWarningText(outcomeOf({ ok: false, fieldErrors }, "accountUnavailable"))).toBeNull();
    expect(overridesWarningText(INITIAL_OUTCOME)).toBeNull();
  });
});

describe("errorFocusTarget", () => {
  const failed = () => ({ fieldErrors: { input: {}, config: { "lime.productId": ["x"] } }, result: null, historyStatus: null });

  it("CA14: does not move focus for the errors the screen opened with", () => {
    const opening = failed();
    expect(errorFocusTarget(opening, opening)).toBeNull();
  });

  it("moves focus to the errors of a submission, even equal to the opening ones", () => {
    expect(errorFocusTarget(failed(), failed())).toBe("config");
    expect(errorFocusTarget(failed(), INITIAL_OUTCOME)).toBe("config");
  });

  it("has no target without errors", () => {
    expect(errorFocusTarget({ ...INITIAL_OUTCOME }, INITIAL_OUTCOME)).toBeNull();
  });
});

describe("resultView", () => {
  it("CA14/CA23: gives the shown result with its history status, its warning and where its bounds came from", () => {
    const outcome = outcomeOf({ ok: true, result, history: "failed" }, "accountUnavailable");
    expect(resultView(outcome, "current")).toEqual({
      result,
      historyStatus: "failed",
      overridesWarning: ptBR.accountData.interpretationWithoutAccountOverrides,
      resultOrigin: "current",
    });
    expect(resultView(INITIAL_OUTCOME, "saved")).toEqual({ result: null, historyStatus: null, overridesWarning: null, resultOrigin: "saved" });
  });
});
