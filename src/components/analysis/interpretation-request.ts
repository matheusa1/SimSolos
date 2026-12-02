import type { PreparedOverrides } from "@/components/interpretation-overrides/prepared-overrides";
import type { InterpretationResponse } from "@/server/analysis/record-interpretation";
import type { LinkedProperty } from "./csv-import/model/property-link";
import type { FormSource } from "./csv-import/model/sample-label";
import { outcomeOf, type Outcome } from "./analysis-outcome-model";

export type InterpretationRequest = { input: unknown; config: unknown; sampleLabel: string | undefined; linked: LinkedProperty | null; source: FormSource };

export type SentOverrides = Pick<PreparedOverrides, "overrides" | "skipHistory" | "expectedUserId">;

export type InterpretationDeps = {
  /** Waits (bounded) for the active source and gives the bounds to send (CA20, CA23). */
  prepare: () => Promise<PreparedOverrides>;
  interpret: (request: InterpretationRequest, sent: SentOverrides) => Promise<InterpretationResponse>;
  /** Whether this request is still the latest one (no newer submission, no `invalidate`). */
  isLatest: () => boolean;
};

/**
 * Waits for the active source, then interprets with its bounds, telling the server for whom they
 * were prepared (CA18). Null when a newer request took over while waiting or interpreting.
 */
export async function interpretWhileLatest(request: InterpretationRequest, deps: InterpretationDeps): Promise<Outcome | null> {
  const { overrides, skipHistory, expectedUserId, warning } = await deps.prepare();
  if (!deps.isLatest()) return null;
  const response = await deps.interpret(request, { overrides, skipHistory, expectedUserId });
  return deps.isLatest() ? outcomeOf(response, warning) : null;
}
