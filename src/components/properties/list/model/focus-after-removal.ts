type FocusAfterRemoval = {
  isGone: () => boolean;
  focus: () => void;
  schedule: (task: () => void) => void;
  maxFrames: number;
};

/** Focuses once the removed element has left the page; after `maxFrames` it focuses anyway. */
export function focusAfterRemoval({ isGone, focus, schedule, maxFrames }: FocusAfterRemoval, frame = 0): void {
  if (isGone() || frame >= maxFrames) return focus();
  schedule(() => focusAfterRemoval({ isGone, focus, schedule, maxFrames }, frame + 1));
}
