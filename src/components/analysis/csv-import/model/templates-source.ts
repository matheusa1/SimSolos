import type { SourceSession } from "@/components/account-data/model/data-source";
import {
  activeData,
  createSourceSwitch,
  memoizeView,
  subscribeWithBrowser,
  type Availability,
  type SourceParts,
  type SourceSwitch,
} from "@/components/account-data/model/source-switch";
import type { ColumnMapping } from "./mapping-types";
import type { SavedMapping } from "./saved-mappings";
import type { SavedMappingsStore } from "./saved-mappings-store";
import { removeFromAccount, saveToAccount, type SaveOutcome, type TemplatesPort } from "./templates-account-changes";

export type { SaveOutcome, TemplatesPort } from "./templates-account-changes";

/** `loading`: the session or the account templates are not known yet; `unavailable`: the account ones failed (CA23). */
export type TemplatesView = { savedMappings: readonly SavedMapping[]; availability: Availability; saving: boolean };

type List = readonly SavedMapping[];
type Parts = SourceParts<List> & { browser: List | null };
type Switch = SourceSwitch<List>;
type Options = { browser: SavedMappingsStore; port: TemplatesPort; timeoutMs: number };

const NONE: List = [];

function viewOf({ browser, ...parts }: Parts): TemplatesView {
  const { data, availability } = activeData(parts, browser, NONE);
  return { savedMappings: data, availability, saving: parts.saving };
}

/** The browser storage is only read for a visitor, and never written for an account (CA03). */
const browserList = (switcher: Switch, browser: SavedMappingsStore) => (switcher.source.get().kind === "account" ? null : browser.getSnapshot());

const isBrowser = (switcher: Switch) => switcher.source.get().kind === "browser";

function saver(switcher: Switch, { browser, port }: Options) {
  return (name: string, mapping: ColumnMapping, options?: { replace?: boolean }): Promise<SaveOutcome> => {
    const replace = options?.replace === true;
    if (isBrowser(switcher)) return switcher.guard.run(async () => ({ ok: true, result: browser.save(name, mapping, { replace }) }));
    return switcher.runForAccount((userId) => saveToAccount(switcher.account, port, userId, { name, mapping, replace }));
  };
}

function remover(switcher: Switch, { browser, port }: Options) {
  return (name: string) => {
    if (isBrowser(switcher)) return switcher.guard.run(async () => (browser.remove(name), { ok: true as const }));
    return switcher.runForAccount((userId) => removeFromAccount(switcher.account, port, userId, name));
  };
}

/** CSV templates of the active source: this browser for visitors, the account for registered users (CA03, CA19). */
export function createTemplatesSource(options: Options) {
  const switcher = createSourceSwitch<List>({ load: options.port.load, timeoutMs: options.timeoutMs });
  const view = memoizeView(viewOf);
  return {
    subscribe: subscribeWithBrowser(switcher, options.browser),
    getSnapshot: () => view({ ...switcher.parts(), browser: browserList(switcher, options.browser) }),
    setSession: (session: SourceSession) => switcher.setSession(session),
    /** Loads the account templates again, to see changes made on another device (CA19). */
    refresh: () => switcher.account.refresh(),
    /** Loads the account templates after a change made outside this source, e.g. the import (CA21). */
    reloadAccount: () => switcher.account.reload(),
    /** Re-reads the browser storage (another tab changed it). */
    reloadBrowser: () => options.browser.reload(),
    save: saver(switcher, options),
    remove: remover(switcher, options),
  };
}

export type TemplatesSource = ReturnType<typeof createTemplatesSource>;
