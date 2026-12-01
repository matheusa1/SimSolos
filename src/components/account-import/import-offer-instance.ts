import { browserStorage } from "@/components/account-data/browser-storage";
import { IMPORT_OFFER_LOAD_TIMEOUT_MS, IMPORT_REQUEST_TIMEOUT_MS } from "@/components/account-data/model/timeouts";
import { readSavedMappings } from "@/components/analysis/csv-import/model/saved-mappings-persistence";
import { templatesSource } from "@/components/analysis/csv-import/templates-source-instance";
import { overridesSource } from "@/components/interpretation-overrides/overrides-source-instance";
import { readOverrides } from "@/components/interpretation-overrides/persistence";
import { getRuleBoundsAction, importRuleBoundsAction } from "@/server/rule-bounds/actions";
import { importCsvTemplatesAction, listCsvTemplatesAction } from "@/server/templates/actions";
import { createImportMemory } from "./model/import-memory";
import { createImportOffer } from "./model/import-offer";
import { loadAccountData } from "./model/load-account-data";

/** One per page load, so a question closed without an answer stays closed until the next one. */
export const importOffer = createImportOffer({
  load: loadAccountData({ listTemplates: listCsvTemplatesAction, getBounds: getRuleBoundsAction }),
  port: { importTemplates: importCsvTemplatesAction, importRules: importRuleBoundsAction },
  readBrowser: () => ({ templates: readSavedMappings(browserStorage()), overrides: readOverrides(browserStorage()) }),
  memory: createImportMemory(browserStorage),
  onImported: () => {
    templatesSource.reloadAccount();
    overridesSource.reloadAccount();
  },
  loadTimeoutMs: IMPORT_OFFER_LOAD_TIMEOUT_MS,
  importTimeoutMs: IMPORT_REQUEST_TIMEOUT_MS,
});
