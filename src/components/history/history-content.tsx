import { HistoryBoard } from "./history-board";
import { HistoryInvite } from "./history-invite";
import { HistoryUnavailable } from "./history-unavailable";
import type { HistoryPageState } from "./model/page-state";

export function HistoryContent({ state }: { state: HistoryPageState }) {
  if (state.kind === "invite") return <HistoryInvite />;
  if (state.kind === "unavailable") return <HistoryUnavailable />;
  return <HistoryBoard items={state.items} page={state.page} totalPages={state.totalPages} />;
}
