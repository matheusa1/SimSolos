import { browserStorage } from "@/components/account-data/browser-storage";
import { ACCOUNT_LOAD_TIMEOUT_MS } from "@/components/account-data/model/timeouts";
import { listCsvTemplatesAction, removeCsvTemplateAction, saveCsvTemplateAction } from "@/server/templates/actions";
import { createSavedMappingsStore } from "./model/saved-mappings-store";
import { createTemplatesSource } from "./model/templates-source";

/** One per page load: the account templates live in memory only and leave with the account (CA08). */
export const templatesSource = createTemplatesSource({
  browser: createSavedMappingsStore(browserStorage),
  port: { load: listCsvTemplatesAction, save: saveCsvTemplateAction, remove: removeCsvTemplateAction },
  timeoutMs: ACCOUNT_LOAD_TIMEOUT_MS,
});
