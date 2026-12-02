import { useCallback } from "react";

/** Callback ref that moves focus to a message as soon as it appears. */
export function useFocusOnMount() {
  return useCallback((node: HTMLElement | null) => node?.focus(), []);
}
