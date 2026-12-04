import { browserStorage } from "@/components/account-data/browser-storage";
import { ACCOUNT_LOAD_TIMEOUT_MS } from "@/components/account-data/model/timeouts";
import { getRuleBoundsAction, restoreAllRuleBoundsAction, saveRuleTableAction } from "@/server/rule-bounds/actions";
import { createOverridesSource } from "./overrides-source";
import { createOverridesStore } from "./store";

/** One per page load: the account bounds live in memory only and leave with the account (CA08). */
export const overridesSource = createOverridesSource({
  browser: createOverridesStore(browserStorage),
  port: {
    load: getRuleBoundsAction,
    saveTable: saveRuleTableAction,
    restoreAll: restoreAllRuleBoundsAction,
  },
  timeoutMs: ACCOUNT_LOAD_TIMEOUT_MS,
});
