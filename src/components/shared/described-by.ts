import { calculatedHintId } from "./calculated-mark";

/** aria-describedby of a number input: unit, calculated hint, then the field's own hint/error ids. */
export function buildDescribedBy(id: string, unit: string | undefined, calculated: boolean | undefined, fieldMessages: string | undefined): string | undefined {
  const ids = [unit ? `${id}-unit` : null, calculated ? calculatedHintId(id) : null, fieldMessages];
  return ids.filter(Boolean).join(" ") || undefined;
}
