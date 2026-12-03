import { AccountError, withAccount, type AccountResult } from "@/server/account";
import { pageFromParam, requireAnalysisId } from "./client-arguments";
import { getAnalysis } from "./get-analysis";
import { listHistory } from "./list-history";
import type { HistoryPage } from "./history-types";
import type { SavedAnalysis } from "./types";

// Read-only helpers for Server Components (not Server Actions): identity comes from the session and
// the arguments (search params) are untrusted. Nothing here writes to the database (CA14).

/** One page of the signed-in user's history (CA13); `rawPage` is the `page` search param. */
export async function loadHistoryPage(rawPage: unknown): Promise<AccountResult<HistoryPage>> {
  return withAccount(({ userId, db }) => listHistory(db, userId, pageFromParam(rawPage)));
}

/** A saved analysis of the signed-in user to reopen (CA14); anything else is "notFound" (CA18). */
export async function loadSavedAnalysis(rawId: unknown): Promise<AccountResult<SavedAnalysis>> {
  return withAccount(async ({ userId, db }) => {
    const saved = await getAnalysis(db, userId, requireAnalysisId(rawId));
    if (!saved) throw new AccountError("notFound");
    return saved;
  });
}
