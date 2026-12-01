import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { initialAnalysisValues } from "../analysis-form-model";
import { INITIAL_OUTCOME } from "../analysis-outcome-model";
import { initialConfigValues } from "../correction-config-model";
import { MANUAL_SOURCE } from "../csv-import/model/sample-label";
import { blankViewState } from "./view-state";

describe("blankViewState", () => {
  it("CA14: without a reopened analysis the screen starts empty, as before", () => {
    const defaults = defaultCorrectionConfig();
    expect(blankViewState(defaults)).toEqual({
      values: initialAnalysisValues(),
      config: initialConfigValues(defaults),
      outcome: INITIAL_OUTCOME,
      source: MANUAL_SOURCE,
      reopened: null,
    });
  });
});
