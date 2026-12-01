/** Upper bound of one load of account templates or bounds; past it the load is failed (CA23). */
export const ACCOUNT_LOAD_TIMEOUT_MS = 4000;

/**
 * How long an interpretation waits for the session and the account data before deciding without
 * them (CA23). Above the load limit, so a load that never answers ends as "unavailable" first.
 */
export const SOURCE_READY_TIMEOUT_MS = 5000;
