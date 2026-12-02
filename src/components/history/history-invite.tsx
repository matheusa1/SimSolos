import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { HistoryLink } from "./history-link";
import { HistoryMessageCard } from "./history-message-card";

const texts = ptBR.history;

/** Guests and anonymous visitors: no analysis, only the invitation (CA02). */
export function HistoryInvite() {
  return (
    <HistoryMessageCard headingId="history-invite-title" title={texts.invite.title} text={texts.invite.text}>
      <HistoryLink href={AUTH_ROUTES.login}>{texts.signIn}</HistoryLink>
      <HistoryLink href={AUTH_ROUTES.register} variant="outline">
        {texts.register}
      </HistoryLink>
    </HistoryMessageCard>
  );
}
