import type { StorageLike } from "@/components/account-data/browser-storage";
import type { ItemKeys } from "./importable-items";

/** Per account in this browser: the answers to the import offer (CA21). */
export const IMPORT_MEMORY_STORAGE_KEY = "solopr.account-import.v1";

/** `declined` is permanent; `known` items are never offered to this account again. */
export type ImportRecord = { declined: boolean; known: ItemKeys };

export type ImportMemory = {
  read: (userId: string) => ImportRecord;
  remember: (userId: string, keys: ItemKeys) => void;
  decline: (userId: string) => void;
};

type GetStorage = () => StorageLike | null;
type Json = Record<string, unknown>;

const asObject = (value: unknown): Json =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : {};

const asTexts = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : []);

/** Corrupted, blocked or missing storage reads as empty. */
function readAll(getStorage: GetStorage): Json {
  try {
    return asObject(JSON.parse(getStorage()?.getItem(IMPORT_MEMORY_STORAGE_KEY) ?? "null"));
  } catch {
    return {};
  }
}

function toRecord(raw: unknown): ImportRecord {
  const { declined, known } = asObject(raw);
  const { templates, rules } = asObject(known);
  return { declined: declined === true, known: { templates: asTexts(templates), rules: asTexts(rules) } };
}

const union = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])];

function merge(a: ImportRecord, b: ImportRecord): ImportRecord {
  const known = { templates: union(a.known.templates, b.known.templates), rules: union(a.known.rules, b.known.rules) };
  return { declined: a.declined || b.declined, known };
}

/** Best effort: when the storage cannot be written, the answers last for this page only. */
function writeRecord(getStorage: GetStorage, userId: string, record: ImportRecord): void {
  try {
    getStorage()?.setItem(IMPORT_MEMORY_STORAGE_KEY, JSON.stringify({ ...readAll(getStorage), [userId]: record }));
  } catch {
    // Storage unavailable (private mode, quota, blocked site data): the page copy is enough.
  }
}

export function createImportMemory(getStorage: GetStorage): ImportMemory {
  const pageCopy = new Map<string, ImportRecord>();
  const read = (userId: string) => merge(toRecord(readAll(getStorage)[userId]), pageCopy.get(userId) ?? toRecord(null));
  const add = (userId: string, change: ImportRecord) => {
    const next = merge(read(userId), change);
    pageCopy.set(userId, next);
    writeRecord(getStorage, userId, next);
  };
  return {
    read,
    remember: (userId, keys) => {
      if (keys.templates.length + keys.rules.length > 0) add(userId, { declined: false, known: keys });
    },
    decline: (userId) => add(userId, { ...toRecord(null), declined: true }),
  };
}
