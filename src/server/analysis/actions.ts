"use server";

import { withAccount } from "@/server/account";
import { saveAnalysis } from "@/server/history";
import { createInterpretationRecorder, type InterpretationResponse } from "./record-interpretation";

const interpretAndRecord = createInterpretationRecorder({ runForAccount: withAccount, save: saveAnalysis, logger: console });

/**
 * Server Action: validates the raw form values, interprets them and, for a registered session user,
 * saves the analysis in the history. Returns a plain, serializable response with the history status.
 * `sampleLabel` identifies the CSV sample (or the samples average) on the form; absent for manual entry.
 */
export async function interpretAnalysisAction(
  input: unknown,
  config: unknown,
  interpretationOverrides?: unknown,
  sampleLabel?: unknown,
): Promise<InterpretationResponse> {
  return interpretAndRecord({ input, config, overrides: interpretationOverrides, sampleLabel });
}
