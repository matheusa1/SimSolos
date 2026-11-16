"use server";

import { interpretAnalysis, type AnalysisResponse } from "./interpret-analysis";

/** Server Action: validates the raw form values and returns a plain, serializable response. */
export async function interpretAnalysisAction(
  input: unknown,
  config: unknown,
  interpretationOverrides?: unknown,
): Promise<AnalysisResponse> {
  return interpretAnalysis(input, config, interpretationOverrides);
}
