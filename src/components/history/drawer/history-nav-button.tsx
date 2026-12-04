import { HistoryOpenButton } from "./history-open-button";

const LOOK =
  "min-h-10 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-0";

/** Looks like the neighbouring NavLinks, but opens the history drawer instead of navigating. */
export function HistoryNavButton({ children }: { children: React.ReactNode }) {
  return <HistoryOpenButton className={LOOK}>{children}</HistoryOpenButton>;
}
