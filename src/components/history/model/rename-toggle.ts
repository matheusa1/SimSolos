export type RenameToggleStep = "open" | "close" | "ignore";

/** While the name is being saved the form stays: closing it would lose a refusal (CA16). */
export function renameToggleStep(isOpen: boolean, isPending: boolean): RenameToggleStep {
  if (isPending) return "ignore";
  return isOpen ? "close" : "open";
}
