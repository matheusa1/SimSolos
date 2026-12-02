import type { AccountResource } from "@/components/account-data/model/account-resource";
import type { MutationFailed, MutationOutcome } from "@/components/account-data/model/mutation-outcome";
import type { AccountResult } from "@/server/account/with-account";
import type { ColumnMapping } from "./mapping-types";
import type { SavedMapping } from "./saved-mappings";
import { planSave, withoutMapping, type SaveResult } from "./saved-mappings-plan";

/** The CSV template Server Actions of the session account. */
export type TemplatesPort = {
  load: () => Promise<AccountResult<SavedMapping[]>>;
  save: (input: { name: string; mapping: ColumnMapping; replace: boolean }) => Promise<AccountResult<SaveResult>>;
  remove: (name: string) => Promise<AccountResult<void>>;
};

export type SaveOutcome = { ok: true; result: SaveResult } | MutationFailed;

type Templates = AccountResource<readonly SavedMapping[]>;

export type SaveRequest = { name: string; mapping: ColumnMapping; replace: boolean };

/**
 * The account decides (CA19); on success the list shown is updated at once, the same way the
 * server did it, and reloaded to match the account. A failure changes nothing and reloads too.
 */
export async function saveToAccount(templates: Templates, port: TemplatesPort, userId: string, request: SaveRequest): Promise<SaveOutcome> {
  const result = await port.save(request);
  if (result.ok && result.data === "saved") {
    const plan = planSave(templates.getSnapshot().data ?? [], request.name, request.mapping, true);
    if (plan.next) templates.commit(userId, plan.next);
  }
  templates.refresh();
  return result.ok ? { ok: true, result: result.data } : { ok: false, reason: result.reason };
}

export async function removeFromAccount(templates: Templates, port: TemplatesPort, userId: string, name: string): Promise<MutationOutcome> {
  const result = await port.remove(name);
  if (result.ok) templates.commit(userId, withoutMapping(templates.getSnapshot().data ?? [], name));
  templates.refresh();
  return result.ok ? { ok: true } : { ok: false, reason: result.reason };
}
