import type { FocusTarget } from "./model/focus-target";

export const FIELD_IDS: Record<FocusTarget, string> = {
  name: "property-name",
  municipality: "property-municipality",
  notes: "property-notes",
  polygon: "property-polygon",
};

/** Moves focus to a field once the refusal has rendered its error. */
export function focusField(target: FocusTarget): void {
  requestAnimationFrame(() => document.getElementById(FIELD_IDS[target])?.focus());
}
