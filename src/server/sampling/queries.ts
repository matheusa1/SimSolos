import { AccountError, withAccount, type AccountResult } from "@/server/account";
import { requireAnalysisId } from "@/server/history/client-arguments";
import { getSampling, type SavedSampling } from "./get-sampling";

// Read-only helpers for Server Components and Server Actions: identity comes from the session and
// the arguments (search params) are untrusted. Nothing here writes to the database.

/** A sampling of the signed-in user to reopen (CA05); anything else is "notFound" (CA08). */
export async function loadSavedSampling(rawId: unknown): Promise<AccountResult<SavedSampling>> {
  return withAccount(async ({ userId, db }) => {
    const saved = await getSampling(db, userId, requireAnalysisId(rawId));
    if (!saved) throw new AccountError("notFound");
    return saved;
  });
}
