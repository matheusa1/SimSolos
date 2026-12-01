import { HistoryOpenButton } from "./history-open-button";

const LOOK =
  "inline-flex min-h-10 items-center rounded-md font-medium text-primary underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-8";

/** Looks like an inline link, but opens the history drawer instead of navigating. */
export function HistoryTextButton({ children }: { children: React.ReactNode }) {
  return <HistoryOpenButton className={LOOK}>{children}</HistoryOpenButton>;
}
