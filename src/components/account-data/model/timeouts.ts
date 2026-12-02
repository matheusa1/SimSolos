/** Upper bound of one load of account templates or bounds; past it the load is failed (CA23). */
export const ACCOUNT_LOAD_TIMEOUT_MS = 4000;

/**
 * How long an interpretation waits for the session and the account data before deciding without
 * them (CA23). Above the load limit, so a load that never answers ends as "unavailable" first.
 */
export const SOURCE_READY_TIMEOUT_MS = 5000;

/** Upper bound of one import request; past it the dialog offers a retry instead of staying blocked (CA23). */
export const IMPORT_REQUEST_TIMEOUT_MS = 15000;

/**
 * Upper bound of the load behind the import offer. Server actions run one at a time, so it may
 * wait behind the screen's own loads; nothing blocks on it, and giving up early would drop the offer.
 */
export const IMPORT_OFFER_LOAD_TIMEOUT_MS = 20000;
