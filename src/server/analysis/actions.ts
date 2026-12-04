"use server";

import { withAccount } from "@/server/account";
import { saveAnalysis } from "@/server/history";
import { createInterpretationRecorder, type InterpretationResponse } from "./record-interpretation";

const interpretAndRecord = createInterpretationRecorder({ runForAccount: withAccount, save: saveAnalysis, logger: console });

/**
 * Server Action: validates the raw form values, interprets them and, for a registered session user,
 * saves the analysis in the history. Returns a plain, serializable response with the history status.
 * `sampleLabel` identifies the CSV sample (or the samples average) on the form; absent for manual entry.
 * `options.skipHistory: true` interprets without saving (the client could not load the account
 * customizations, CA23); `options.expectedUserId` is the account the bounds were prepared for (null:
 * this browser), saved only when it is the session user (CA18). Otherwise the response reports `failed`.
 * `options.propertyId` links the saved analysis to one of the user's properties (CA16); any other
 * property saves nothing and reports `failed`, while the interpretation is still returned (CA11).
 * `options.location` ({ lng, lat }) is the plot position saved with the analysis (CA09); like a
 * foreign property, a malformed point, a point without a property or outside it saves nothing (CA10).
 */
export async function interpretAnalysisAction(
  input: unknown,
  config: unknown,
  interpretationOverrides?: unknown,
  sampleLabel?: unknown,
  options?: unknown,
): Promise<InterpretationResponse> {
  const { skipHistory, expectedUserId, propertyId, location } = (options ?? {}) as Record<string, unknown>;
  const overrides = interpretationOverrides;
  return interpretAndRecord({ input, config, overrides, sampleLabel, propertyId, location, skipHistory, expectedUserId });
}
