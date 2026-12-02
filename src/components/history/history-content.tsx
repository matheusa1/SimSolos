import { HistoryBoard } from "./history-board";
import { HistoryInvite } from "./history-invite";
import { HistoryUnavailable } from "./history-unavailable";
import type { HistoryPageState } from "./model/page-state";

type HistoryContentProps = {
  state: HistoryPageState;
  onReload: (page: number | null) => void;
  onPageChange: (page: number) => void;
};

export function HistoryContent({ state, onReload, onPageChange }: HistoryContentProps) {
  if (state.kind === "invite") return <HistoryInvite />;
  if (state.kind === "unavailable") return <HistoryUnavailable />;
  return (
    <HistoryBoard
      items={state.items}
      page={state.page}
      totalPages={state.totalPages}
      reload={onReload}
      onPageChange={onPageChange}
    />
  );
}
