import type { ColumnMapping } from "./mapping-types";
import { sameName, type SavedMapping } from "./saved-mappings";

export type SaveResult = "saved" | "exists" | "empty-name";

export type SavePlan = { result: SaveResult; next?: readonly SavedMapping[] };

/** Same rules everywhere (CA19): trimmed name, case-insensitive clash answered "exists" unless replacing in place. */
export function planSave(list: readonly SavedMapping[], name: string, mapping: ColumnMapping, replace: boolean): SavePlan {
  const trimmed = name.trim();
  if (trimmed === "") return { result: "empty-name" };
  const entry: SavedMapping = { name: trimmed, mapping };
  const exists = list.some((saved) => sameName(saved.name, trimmed));
  if (!exists) return { result: "saved", next: [...list, entry] };
  if (!replace) return { result: "exists" };
  return { result: "saved", next: list.map((saved) => (sameName(saved.name, trimmed) ? entry : saved)) };
}

/** The list without the mapping of that name (case-insensitive); the same list when it is absent. */
export function withoutMapping(list: readonly SavedMapping[], name: string): readonly SavedMapping[] {
  const next = list.filter((saved) => !sameName(saved.name, name));
  return next.length === list.length ? list : next;
}
