import { ptBR } from "@/i18n/pt-BR";
import { LIST_HEADING_ID } from "./focus-ids";
import { HistoryEmpty } from "./history-empty";
import { HistoryItem } from "./history-item";
import { HistoryPagination } from "./history-pagination";
import type { HistoryItemView } from "./model/item-view";
import type { HistoryBoardActions } from "./use-history-board";

type HistoryListProps = {
  items: HistoryItemView[];
  page: number;
  totalPages: number;
  board: HistoryBoardActions;
  onPageChange: (page: number) => void;
};

export function HistoryList({ items, page, totalPages, board, onPageChange }: HistoryListProps) {
  if (items.length === 0) return <HistoryEmpty />;
  return (
    <section aria-labelledby={LIST_HEADING_ID} className="flex flex-col gap-4">
      <h2
        id={LIST_HEADING_ID}
        tabIndex={-1}
        className="rounded-sm text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {ptBR.history.listTitle}
      </h2>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <HistoryItem key={item.id} item={item} page={page} itemCount={items.length} board={board} />
        ))}
      </ul>
      <HistoryPagination
        page={page}
        totalPages={totalPages}
        onNavigate={board.startPageChange}
        onPageChange={onPageChange}
      />
    </section>
  );
}
