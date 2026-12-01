import { ptBR } from "@/i18n/pt-BR";
import type { SummaryEntryView } from "./model/item-view";

export function HistorySummary({ entries }: { entries: SummaryEntryView[] }) {
  return (
    <div className="@container">
      <dl aria-label={ptBR.history.summaryLabel} className="grid grid-cols-2 gap-x-3 gap-y-2 @md:grid-cols-3 @2xl:grid-cols-5">
        {entries.map((entry) => (
          <div key={entry.key} className="flex min-w-0 flex-col">
            <dt className="text-xs wrap-break-word text-muted-foreground">{entry.label}</dt>
            <dd className="text-sm font-medium wrap-break-word tabular-nums">{entry.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
