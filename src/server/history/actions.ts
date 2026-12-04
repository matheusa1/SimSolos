"use server";

import { historyPageState, type HistoryPageState } from "@/components/history/model/page-state";
import { AccountError, withAccount, type AccountResult } from "@/server/account";
import { requireAnalysisId, requireAnalysisName } from "./client-arguments";
import { deleteAnalysis } from "./delete-analysis";
import { loadHistoryScreen } from "./history-page";
import { renameAnalysis } from "./rename-analysis";

// Every export here is a public endpoint: identity comes only from the session, and no function
// takes a user id or a database. Saving is not exposed; the interpretation action does it.

/** Server Action: sets or erases (blank) the name of one of the user's analyses (CA16). */
export async function renameAnalysisAction(id: unknown, name: unknown): Promise<AccountResult<void>> {
  return withAccount(async ({ userId, db }) => {
    const analysisId = requireAnalysisId(id);
    const renamed = await renameAnalysis(db, userId, analysisId, requireAnalysisName(name));
    if (!renamed) throw new AccountError("notFound");
  });
}

/** Server Action: permanently deletes one of the user's analyses, after the UI confirmed it (CA17). */
export async function deleteAnalysisAction(id: unknown): Promise<AccountResult<void>> {
  return withAccount(async ({ userId, db }) => {
    const deleted = await deleteAnalysis(db, userId, requireAnalysisId(id));
    if (!deleted) throw new AccountError("notFound");
  });
}

/** Server Action: the history state for the drawer; an invalid or out-of-range page is adjusted (CA03). */
export async function loadHistoryPageAction(rawPage: unknown): Promise<HistoryPageState> {
  return historyPageState(await loadHistoryScreen(rawPage));
}
