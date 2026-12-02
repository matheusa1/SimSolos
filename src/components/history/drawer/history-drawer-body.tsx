import { HistoryContent } from "../history-content";
import type { HistoryLoad } from "../model/history-load";
import { HistoryDrawerError, HistoryDrawerLoading } from "./history-drawer-states";

export type HistoryDrawerBodyProps = {
  load: HistoryLoad;
  onRetry: () => void;
  onReload: (page: number | null) => void;
  onPageChange: (page: number) => void;
};

/** Content by phase; a reload keeps the list on screen and only marks it busy. */
export function HistoryDrawerBody({ load, onRetry, onReload, onPageChange }: HistoryDrawerBodyProps) {
  if (load.phase === "error") return <HistoryDrawerError onRetry={onRetry} />;
  if (!load.content && load.phase === "loading") return <HistoryDrawerLoading />;
  if (!load.content) return null;
  return (
    <div aria-busy={load.phase === "loading"}>
      <HistoryContent state={load.content} onReload={onReload} onPageChange={onPageChange} />
    </div>
  );
}
