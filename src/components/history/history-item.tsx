import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { ItemActions } from "./actions/item-actions";
import { itemHeadingId } from "./focus-ids";
import { HistorySummary } from "./history-summary";
import { LocalDateTime } from "./local-date-time";
import type { HistoryItemView } from "./model/item-view";
import type { HistoryBoardActions } from "./use-history-board";

type HistoryItemProps = { item: HistoryItemView; page: number; itemCount: number; board: HistoryBoardActions };

export function HistoryItem({ item, ...actionProps }: HistoryItemProps) {
  const dateId = `history-item-date-${item.id}`;
  return (
    <li>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <ItemHeading item={item} dateId={dateId} />
          <HistorySummary entries={item.summary} />
          <ItemActions item={item} dateId={dateId} {...actionProps} />
        </CardContent>
      </Card>
    </li>
  );
}

function ItemHeading({ item, dateId }: { item: HistoryItemView; dateId: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3
        id={itemHeadingId(item.id)}
        tabIndex={-1}
        className="rounded-sm text-base font-semibold wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {item.title}
      </h3>
      <SampleText text={item.sampleText} />
      <SampleText text={item.propertyText} />
      <p id={dateId} className="text-sm text-muted-foreground">
        {ptBR.history.interpretedAt} <LocalDateTime iso={item.interpretedAt} />
      </p>
    </div>
  );
}

function SampleText({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="text-sm wrap-anywhere">{text}</p>;
}
