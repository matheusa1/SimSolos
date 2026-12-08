export const ADD_SAMPLE_ID = "samples-add";

/** The button that added the first sample leaves the screen; focus follows to the panel's one once it exists. */
export function focusAddSample(): void {
  requestAnimationFrame(() => document.getElementById(ADD_SAMPLE_ID)?.focus());
}
