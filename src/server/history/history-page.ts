import { getDb } from "@/server/db/client";
import { createHistoryPageLoader } from "./page-loader";
import { loadHistoryPage } from "./queries";

/** What the history page loads: the account's page, checking the database for guests (CA02, CA23). */
export const loadHistoryScreen = createHistoryPageLoader({ loadHistory: loadHistoryPage, getDb, logger: console });
