import type { SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { ItemKeys } from "../importable-items";

export const NO_KEYS: ItemKeys = { templates: [], rules: [] };

export const template = (name: string, header = "Argila"): SavedMapping => ({
  name,
  mapping: { delimiter: ";", columns: { clayPercent: { header, unit: "percent" } } },
});

export const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

export function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}
