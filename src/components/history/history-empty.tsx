import { ptBR } from "@/i18n/pt-BR";
import { LIST_HEADING_ID } from "./focus-ids";
import { HistoryLink } from "./history-link";
import { HistoryMessageCard } from "./history-message-card";

const texts = ptBR.history;

export function HistoryEmpty() {
  return (
    <HistoryMessageCard headingId={LIST_HEADING_ID} title={texts.empty.title} text={texts.empty.text}>
      <HistoryLink href="/analysis">{texts.interpret}</HistoryLink>
    </HistoryMessageCard>
  );
}
