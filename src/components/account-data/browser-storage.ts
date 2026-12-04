export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** This browser's storage; null on the server or when the site data is blocked. */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
