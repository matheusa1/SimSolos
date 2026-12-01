import type { ResourceSnapshot } from "@/components/account-data/model/account-resource";
import type { DataSource } from "@/components/account-data/model/data-source";
import type { InterpretationOverrides } from "@/reference-data";

/** Shown with the result: the account customizations could not be used, or the session could not be verified (CA23). */
export type OverridesWarning = "accountUnavailable" | "sessionUnknown";

/**
 * What an interpretation is sent with. `skipHistory` asks the server not to save it: its bounds may
 * not be the user's, so it must not enter the history as if they were. `expectedUserId` is the
 * account the bounds belong to (null for this browser): the server saves only for that same user.
 */
export type PreparedOverrides = {
  overrides: InterpretationOverrides;
  skipHistory: boolean;
  warning: OverridesWarning | null;
  expectedUserId: string | null;
};

type AccountOverrides = ResourceSnapshot<InterpretationOverrides>;

const NO_CUSTOMIZATION: InterpretationOverrides = {};

/** Whether an interpretation may be sent now; otherwise it waits (never past a time limit). */
export function isSourceReady(source: DataSource, account: AccountOverrides): boolean {
  if (source.kind === "pending") return false;
  if (source.kind === "browser") return true;
  return account.userId === source.userId && !account.loading;
}

/**
 * The bounds of the active source, decided once the wait is over (CA03, CA20, CA23):
 * - this browser for a visitor; not saved when the session could not be read or never resolved;
 * - the account's own bounds for a registered user, never the browser's;
 * - the default rules, with a warning and without saving, when the account ones are not available.
 */
export function preparedOverrides(
  source: DataSource,
  browser: InterpretationOverrides,
  account: AccountOverrides,
): PreparedOverrides {
  if (source.kind !== "account") {
    const confirmed = source.kind === "browser" && source.confirmed;
    return { overrides: browser, skipHistory: !confirmed, warning: confirmed ? null : "sessionUnknown", expectedUserId: null };
  }
  const expectedUserId = source.userId;
  const loaded = account.userId === source.userId && account.status === "ready" && account.data !== null;
  if (loaded) return { overrides: account.data ?? NO_CUSTOMIZATION, skipHistory: false, warning: null, expectedUserId };
  return { overrides: NO_CUSTOMIZATION, skipHistory: true, warning: "accountUnavailable", expectedUserId };
}
