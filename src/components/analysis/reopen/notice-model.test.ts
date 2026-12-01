import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { reopenedNotice, reopenedWarning } from "./notice-model";
import { blankViewState } from "./view-state";

describe("reopenedWarning", () => {
  const outdated = { rulesOutdated: true };

  it("CA15: no warning for an analysis saved with the current rules", () => {
    expect(reopenedWarning({ rulesOutdated: false }, { isSavedOutcome: true, hasResult: true })).toBeNull();
  });

  it("CA15: says the shown result was recalculated with updated rules", () => {
    expect(reopenedWarning(outdated, { isSavedOutcome: true, hasResult: true })).toBe("recalculated");
  });

  it("CA15: without a result, says the saved data needs review under the updated rules", () => {
    expect(reopenedWarning(outdated, { isSavedOutcome: true, hasResult: false })).toBe("needsReview");
  });

  it("CA15: the warning leaves with the recalculated result, after a new interpretation", () => {
    expect(reopenedWarning(outdated, { isSavedOutcome: false, hasResult: true })).toBeNull();
  });
});

describe("reopenedNotice", () => {
  const reopened = { title: "Talhão", sampleText: null, interpretedAt: "2026-11-20T13:45:00.000Z", rulesOutdated: true };
  const start = { ...blankViewState(defaultCorrectionConfig()), reopened };

  it("CA15: shows nothing on a screen without an open analysis", () => {
    const blank = blankViewState(defaultCorrectionConfig());
    expect(reopenedNotice(blank, blank.outcome)).toBeNull();
  });

  it("CA14: identifies the open analysis, warning while the reopened outcome is shown", () => {
    expect(reopenedNotice(start, start.outcome)).toEqual({ ...reopened, warning: "needsReview" });
  });

  it("CA15: keeps the identification without the warning after another outcome", () => {
    expect(reopenedNotice(start, { ...start.outcome })).toEqual({ ...reopened, warning: null });
  });
});
