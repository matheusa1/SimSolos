import { HistoryButton } from "@/components/history/history-button";
import { HistoryLink } from "@/components/history/history-link";
import { HistoryMessageCard } from "@/components/history/history-message-card";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.reopen;

const HEADING_ID = "reopen-message-title";

/** The same screen for a missing, foreign or malformed id: it carries nothing of the request (CA18). */
export function AnalysisNotFound() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader title={ptBR.analysis.title} />
      <HistoryMessageCard headingId={HEADING_ID} title={texts.notFound.title} text={texts.notFound.text}>
        <HistoryButton>{texts.notFound.history}</HistoryButton>
        <HistoryLink href="/analysis" variant="outline">
          {texts.notFound.interpret}
        </HistoryLink>
      </HistoryMessageCard>
    </div>
  );
}

/** Guests and anonymous visitors, whatever the id: it never tells whether the analysis exists (CA18). */
export function ReopenInvite() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader title={ptBR.analysis.title} />
      <HistoryMessageCard headingId={HEADING_ID} title={texts.invite.title} text={texts.invite.text}>
        <HistoryLink href={AUTH_ROUTES.login}>{ptBR.history.signIn}</HistoryLink>
        <HistoryLink href={AUTH_ROUTES.register} variant="outline">
          {ptBR.history.register}
        </HistoryLink>
        <HistoryLink href="/analysis" variant="outline">
          {texts.invite.interpret}
        </HistoryLink>
      </HistoryMessageCard>
    </div>
  );
}
