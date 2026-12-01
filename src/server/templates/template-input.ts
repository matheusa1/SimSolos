import type { ColumnMapping } from "@/components/analysis/csv-import/model/mapping-types";
import { sanitizeSavedMappings, type SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import { AccountError } from "@/server/account/with-account";

export const MAX_TEMPLATE_NAME_LENGTH = 100;
export const MAX_HEADER_LENGTH = 200;
export const MAX_IMPORT_SIZE = 100;

export type SaveTemplateInput = { name: string; mapping: ColumnMapping; replace: boolean };

type Json = Record<string, unknown>;

/** Stands in for the name so the browser validation can check a mapping alone. */
const PLACEHOLDER_NAME = "mapping";

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const headersWithinLimit = (mapping: ColumnMapping): boolean =>
  Object.values(mapping.columns).every((choice) => choice.header.length <= MAX_HEADER_LENGTH);

/** Whether the server would keep this entry; the others are ignored by the import. */
export const withinLimits = ({ name, mapping }: SavedMapping): boolean =>
  name.trim().length <= MAX_TEMPLATE_NAME_LENGTH && headersWithinLimit(mapping);

function parseMapping(raw: unknown): ColumnMapping {
  const [entry] = sanitizeSavedMappings([{ name: PLACEHOLDER_NAME, mapping: raw }]);
  if (!entry || !headersWithinLimit(entry.mapping)) throw new AccountError("invalid");
  return entry.mapping;
}

export function parseTemplateName(raw: unknown): string {
  if (typeof raw !== "string") throw new AccountError("invalid");
  return raw;
}

/** A save payload from the client; an empty name is left for the repository to answer "empty-name". */
export function parseSaveInput(raw: unknown): SaveTemplateInput {
  if (!isObject(raw)) throw new AccountError("invalid");
  const name = parseTemplateName(raw.name);
  if (name.trim().length > MAX_TEMPLATE_NAME_LENGTH) throw new AccountError("invalid");
  return { name, mapping: parseMapping(raw.mapping), replace: raw.replace === true };
}

/** Browser mappings to import: malformed or oversized entries are dropped, names come back trimmed. */
export function parseImportInput(raw: unknown): SavedMapping[] {
  if (!Array.isArray(raw) || raw.length > MAX_IMPORT_SIZE) throw new AccountError("invalid");
  return sanitizeSavedMappings(raw)
    .filter(withinLimits)
    .map((saved) => ({ name: saved.name.trim(), mapping: saved.mapping }));
}
