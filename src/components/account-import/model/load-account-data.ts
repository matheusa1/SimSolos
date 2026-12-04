import type { SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { InterpretationOverrides } from "@/reference-data";
import type { AccountResult } from "@/server/account/with-account";
import type { ImportData } from "./importable-items";

export type AccountDataPort = {
  listTemplates: () => Promise<AccountResult<SavedMapping[]>>;
  getBounds: () => Promise<AccountResult<InterpretationOverrides>>;
};

/** What the account has, to compare with this browser; any failure fails the whole load (CA23). */
export function loadAccountData({ listTemplates, getBounds }: AccountDataPort) {
  return async (): Promise<AccountResult<ImportData>> => {
    const [templates, bounds] = await Promise.all([listTemplates(), getBounds()]);
    if (!templates.ok) return templates;
    if (!bounds.ok) return bounds;
    return { ok: true, data: { templates: templates.data, overrides: bounds.data } };
  };
}
