import type { FieldErrors } from "./validation";

export type ErrorFocusPlan = { action: "focus" } | { action: "announce"; message: string };

/**
 * Focusing a field reads its error. When the first invalid one already has focus (submitted with
 * Enter), nothing would be read, so its error has to be announced instead.
 */
export function planErrorFocus(
  isAlreadyFocused: boolean,
  fieldName: string,
  fieldErrors: FieldErrors<string>,
): ErrorFocusPlan {
  if (!isAlreadyFocused) return { action: "focus" };
  return { action: "announce", message: fieldErrors[fieldName] ?? "" };
}
