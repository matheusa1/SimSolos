import type { LinkState, LinkedProperty } from "./property-link";

export type LinkAction = "open" | "choose" | "remove" | "cancel";
export type FocusTarget = "heading" | "trigger";

/** Where focus goes after each action: the control that fired it may have just left the screen. */
export function focusAfter(action: LinkAction): FocusTarget {
  return action === "open" ? "heading" : "trigger";
}

/** On reopening to change, the current choice gets focus instead of the first item. */
export function focusedOptionId(options: readonly LinkedProperty[], linked: LinkedProperty | null): string | null {
  const selected = options.find((option) => option.id === linked?.id);
  return (selected ?? options[0])?.id ?? null;
}

export type LinkAnnouncement = { kind: "loading" | "loaded" | "chosen" | "removed"; name: string };

/** What the polite live region says; failures, empty list and sign-in are announced by the focused notice. */
export function announcementOf(state: LinkState): LinkAnnouncement | null {
  if (state.load === "loading") return { kind: "loading", name: "" };
  if (state.load === "ok") return { kind: "loaded", name: "" };
  if (state.event === "chosen" && state.linked) return { kind: "chosen", name: state.linked.name };
  if (state.event === "removed") return { kind: "removed", name: "" };
  return null;
}
