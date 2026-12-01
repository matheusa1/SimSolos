import { vi } from "vitest";
import type { SourceSession } from "@/components/account-data/model/data-source";
import type { AccountResult } from "@/server/account/with-account";
import { createImportMemory } from "../import-memory";
import type { ImportData } from "../importable-items";
import { createImportOffer } from "../import-offer";
import type { ImportPort } from "../run-import";
import { flush, memoryStorage, template } from "./fixtures";

const SETTLED = { error: null, isPending: false };
const user = (id: string, flags = {}): SourceSession => ({ ...SETTLED, data: { user: { id, emailVerified: true, isAnonymous: false, ...flags } } });

export const sessions = {
  pending: { data: null, error: null, isPending: true } as SourceSession,
  absent: { ...SETTLED, data: null } as SourceSession,
  anonymous: user("anon", { isAnonymous: true }),
  unconfirmed: user("u-new", { emailVerified: false }),
  broken: { data: null, error: new Error("unreachable"), isPending: false } as SourceSession,
  ana: user("u-ana"),
  bia: user("u-bia"),
};

export const BROWSER: ImportData = { templates: [template("comum"), template("Local")], overrides: { calcium: [2.5, 4.5] } };
export const ACCOUNT: ImportData = { templates: [template("Comum")], overrides: {} };

export function createWorld() {
  const world = { browser: BROWSER, account: ACCOUNT, loadFails: false };
  const storage = memoryStorage();
  const port = {
    importTemplates: vi.fn<ImportPort["importTemplates"]>(async (list) => ({ ok: true, data: list.length })),
    importRules: vi.fn<ImportPort["importRules"]>(async () => ({ ok: true, data: { added: 1, overrides: {} } })),
  };
  const load = vi.fn(async (): Promise<AccountResult<ImportData>> =>
    world.loadFails ? { ok: false, reason: "unavailable" } : { ok: true, data: world.account },
  );
  const onImported = vi.fn();
  /** A new page load of this browser: same storage, nothing else kept. */
  const openPage = () =>
    createImportOffer({
      load,
      port,
      readBrowser: () => world.browser,
      memory: createImportMemory(() => storage),
      onImported,
      loadTimeoutMs: 1000,
      importTimeoutMs: 1000,
    });
  return { world, storage, port, load, onImported, openPage };
}

export async function signedIn(world = createWorld(), session = sessions.ana) {
  const offer = world.openPage();
  offer.setSession(session);
  await flush();
  return { ...world, offer };
}
