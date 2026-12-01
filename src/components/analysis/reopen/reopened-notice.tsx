import { AlertTriangle } from "lucide-react";
import { HistoryLink } from "@/components/history/history-link";
import { LocalDateTime } from "@/components/history/local-date-time";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import type { ReopenedNoticeModel, ReopenedWarning } from "./notice-model";

const texts = ptBR.reopen;

const TITLE_ID = "reopened-analysis-title";

/** Which saved analysis is on the form, with the way back to the history (CA14). */
export function ReopenedNotice({ notice }: { notice: ReopenedNoticeModel | null }) {
  if (!notice) return null;
  return (
    <section aria-labelledby={TITLE_ID}>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <ReopenedIdentification notice={notice} />
            <HistoryLink href="/history" variant="outline" className="self-start md:shrink-0 md:self-center">
              {texts.backToHistory}
            </HistoryLink>
          </div>
          <RulesWarning warning={notice.warning} />
        </CardContent>
      </Card>
    </section>
  );
}

function ReopenedIdentification({ notice }: { notice: ReopenedNoticeModel }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h2 id={TITLE_ID} className="flex flex-col gap-1">
        <span className="text-sm font-normal text-muted-foreground">{texts.eyebrow}</span>{" "}
        <span className="text-lg font-semibold wrap-anywhere">{notice.title}</span>
      </h2>
      <SampleText text={notice.sampleText} />
      <p className="text-sm text-muted-foreground">
        {texts.interpretedAt} <LocalDateTime iso={notice.interpretedAt} />
      </p>
    </div>
  );
}

function SampleText({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="text-sm wrap-anywhere">{text}</p>;
}

/** `note`: it is there from the start, so it must not interrupt like the Alert default. */
function RulesWarning({ warning }: { warning: ReopenedWarning | null }) {
  if (!warning) return null;
  return (
    <Alert role="note">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription className="text-foreground">{texts.warning[warning]}</AlertDescription>
    </Alert>
  );
}
