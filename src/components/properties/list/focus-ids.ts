import { focusAfterRemoval } from "./model/focus-after-removal";

/** Heading of the list, or of the empty state that replaces it; focus lands here after a deletion. */
export const LIST_HEADING_ID = "properties-list-heading";

const MAX_FRAMES = 120;

/** The row leaves with the refresh: focus goes to the list heading once its trigger is gone. */
export function focusHeadingWhenGone(trigger: HTMLElement | null): void {
  focusAfterRemoval({
    isGone: () => !trigger?.isConnected,
    focus: () => document.getElementById(LIST_HEADING_ID)?.focus(),
    schedule: requestAnimationFrame,
    maxFrames: MAX_FRAMES,
  });
}
