import { MUTATION_OK, type MutationOutcome } from "@/components/account-data/model/mutation-outcome";
import { waitFor } from "@/components/account-data/model/snapshot-cell";
import {
  activeData,
  createSourceSwitch,
  memoizeView,
  subscribeWithBrowser,
  type Availability,
  type SourceParts,
  type SourceSwitch,
} from "@/components/account-data/model/source-switch";
import type { SourceSession } from "@/components/account-data/model/data-source";
import type { InterpretationOverrides } from "@/reference-data";
import type { AccountResult } from "@/server/account/with-account";
import { applyToAccount, type AccountStep, type OverridesChange, type RuleBoundsActions } from "./account-changes";
import { isSourceReady, preparedOverrides, type PreparedOverrides } from "./prepared-overrides";
import type { OverridesStore } from "./store";

/** The rule-bounds Server Actions of the session account. */
export type RuleBoundsPort = RuleBoundsActions & { load: () => Promise<AccountResult<InterpretationOverrides>> };

/** `loading`: the session or the account bounds are not known yet; `unavailable`: the account ones failed (CA23). */
export type OverridesView = { overrides: InterpretationOverrides; availability: Availability; saving: boolean };

type Parts = SourceParts<InterpretationOverrides> & { browser: InterpretationOverrides | null };
type Switch = SourceSwitch<InterpretationOverrides>;
type Options = { browser: OverridesStore; port: RuleBoundsPort; timeoutMs: number };

const NONE: InterpretationOverrides = {};

function viewOf({ browser, ...parts }: Parts): OverridesView {
  const { data, availability } = activeData(parts, browser, NONE);
  return { overrides: data, availability, saving: parts.saving };
}

/** The browser storage is only read for a visitor, and never written for an account (CA03). */
function browserBounds(switcher: Switch, browser: OverridesStore): InterpretationOverrides | null {
  return switcher.source.get().kind === "account" ? null : browser.getSnapshot();
}

function applyToBrowser(browser: OverridesStore, step: AccountStep): MutationOutcome {
  if (step.kind === "restoreAll") browser.restoreAll();
  else step.changes.forEach((change) => (change.kind === "save" ? browser.saveRule(change.ruleId, change.bounds) : browser.restoreRule(change.ruleId)));
  return MUTATION_OK;
}

function changer(switcher: Switch, { browser, port }: Options) {
  return (step: AccountStep): Promise<MutationOutcome> => {
    if (switcher.source.get().kind === "browser") return switcher.guard.run(async () => applyToBrowser(browser, step));
    return switcher.runForAccount((userId) => applyToAccount(switcher.account, port, userId, step));
  };
}

/** The bounds an interpretation is sent with, once the active source is known or `ms` elapsed (CA20, CA23). */
function preparer(switcher: Switch, browser: OverridesStore) {
  return async (ms: number): Promise<PreparedOverrides> => {
    const ready = () => isSourceReady(switcher.source.get(), switcher.account.getSnapshot());
    await waitFor({ get: ready, subscribe: switcher.subscribe }, (isReady) => isReady, ms);
    return preparedOverrides(switcher.source.get(), browserBounds(switcher, browser) ?? NONE, switcher.account.getSnapshot());
  };
}

/** Customized bounds of the active source: this browser for visitors, the account for registered users. */
export function createOverridesSource(options: Options) {
  const switcher = createSourceSwitch({ load: options.port.load, timeoutMs: options.timeoutMs });
  const view = memoizeView(viewOf);
  const change = changer(switcher, options);
  return {
    subscribe: subscribeWithBrowser(switcher, options.browser),
    getSnapshot: () => view({ ...switcher.parts(), browser: browserBounds(switcher, options.browser) }),
    setSession: (session: SourceSession) => switcher.setSession(session),
    /** Loads the account bounds again, to see changes made on another device (CA20). */
    refresh: () => switcher.account.refresh(),
    /** Loads the account bounds after a change made outside this source, e.g. the import (CA21). */
    reloadAccount: () => switcher.account.reload(),
    /** Re-reads the browser storage (another tab changed it). */
    reloadBrowser: () => options.browser.reload(),
    apply: (changes: readonly OverridesChange[]) => change({ kind: "table", changes }),
    restoreAll: () => change({ kind: "restoreAll" }),
    prepare: preparer(switcher, options.browser),
  };
}

export type OverridesSource = ReturnType<typeof createOverridesSource>;
export type { OverridesChange } from "./account-changes";
