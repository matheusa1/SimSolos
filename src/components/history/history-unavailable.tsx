import { ptBR } from "@/i18n/pt-BR";
import { HistoryLink } from "./history-link";
import { HistoryMessageCard } from "./history-message-card";

const texts = ptBR.history;

export function HistoryUnavailable() {
  return (
    <HistoryMessageCard headingId="history-unavailable-title" title={texts.unavailable.title} text={texts.unavailable.text}>
      <HistoryLink href="/analysis">{texts.interpret}</HistoryLink>
    </HistoryMessageCard>
  );
}
