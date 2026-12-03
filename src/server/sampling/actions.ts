"use server";

import { AccountError, withAccount, type AccountResult } from "@/server/account";
import { requireAnalysisId } from "@/server/history/client-arguments";
import { deleteSampling } from "./delete-sampling";
import { parseSamplingEntry } from "./entry";
import { getSampling, type SavedSampling } from "./get-sampling";
import { parsePlacement } from "./placement";
import { saveSampling } from "./save-sampling";
import { updateSamplingPlacement } from "./update-sampling";

// Every export here is a public endpoint: identity comes only from the session, and no function
// takes a user id or a database. Invalid input and foreign ids are expected failures, never thrown.

/** Server Action: saves a whole CSV import as a new sampling of the signed-in user (CA01). */
export async function saveSamplingAction(raw: unknown): Promise<AccountResult<{ id: string }>> {
  return withAccount(async ({ userId, db }) => {
    const entry = parseSamplingEntry(raw);
    if (!entry) throw new AccountError("invalid");
    return saveSampling(db, userId, entry);
  });
}

/** Server Action: rewrites the link and the plot positions of the user's sampling (CA02). */
export async function updateSamplingPlacementAction(id: unknown, raw: unknown): Promise<AccountResult<void>> {
  return withAccount(async ({ userId, db }) => {
    const samplingId = requireAnalysisId(id);
    const placement = parsePlacement(raw);
    if (!placement) throw new AccountError("invalid");
    await updateSamplingPlacement(db, userId, samplingId, placement);
  });
}

/** Server Action: reads one of the user's samplings to reopen it (CA07). */
export async function getSamplingAction(id: unknown): Promise<AccountResult<SavedSampling>> {
  return withAccount(async ({ userId, db }) => {
    const saved = await getSampling(db, userId, requireAnalysisId(id));
    if (!saved) throw new AccountError("notFound");
    return saved;
  });
}

/** Server Action: permanently deletes one of the user's samplings (CA09). */
export async function deleteSamplingAction(id: unknown): Promise<AccountResult<void>> {
  return withAccount(async ({ userId, db }) => {
    await deleteSampling(db, userId, requireAnalysisId(id));
  });
}
