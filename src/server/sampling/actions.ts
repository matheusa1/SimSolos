"use server";

import { AccountError, withAccount, type AccountResult } from "@/server/account";
import { requireAnalysisId } from "@/server/history/client-arguments";
import { deleteSampling } from "./delete-sampling";
import { parseSamplingDocument } from "./document";
import { parseSamplingEntry } from "./entry";
import type { SavedSampling } from "./get-sampling";
import { loadSavedSampling } from "./queries";
import { saveSampling } from "./save-sampling";
import type { SamplingWriteResult } from "./types";
import { updateSampling } from "./update-sampling";
import { withSamplingWrite } from "./write-result";

// Every export here is a public endpoint: identity comes only from the session, and no function
// takes a user id or a database. Invalid input and foreign ids are expected failures, never thrown.

/** Server Action: saves a whole sampling, CSV or manual, as a new sampling of the signed-in user (CA07). */
export async function saveSamplingAction(raw: unknown): Promise<SamplingWriteResult<{ id: string }>> {
  return withSamplingWrite(async ({ userId, db }) => {
    const entry = parseSamplingEntry(raw);
    if (!entry) throw new AccountError("invalid");
    return saveSampling(db, userId, entry);
  });
}

/**
 * Server Action: rewrites the user's sampling with the whole document (name, link, samples and
 * positions) in one go (CA07, CA08); a deleted or foreign one is "notFound" and never recreated (CA11).
 */
export async function updateSamplingAction(id: unknown, raw: unknown): Promise<SamplingWriteResult<void>> {
  return withSamplingWrite(async ({ userId, db }) => {
    const samplingId = requireAnalysisId(id);
    const document = parseSamplingDocument(raw);
    if (!document) throw new AccountError("invalid");
    await updateSampling(db, userId, samplingId, document);
  });
}

/** Server Action: reads one of the user's samplings to reopen it (CA09). */
export async function getSamplingAction(id: unknown): Promise<AccountResult<SavedSampling>> {
  return loadSavedSampling(id);
}

/** Server Action: permanently deletes one of the user's samplings; analyses stay (CA11). */
export async function deleteSamplingAction(id: unknown): Promise<AccountResult<void>> {
  return withAccount(async ({ userId, db }) => {
    await deleteSampling(db, userId, requireAnalysisId(id));
  });
}
