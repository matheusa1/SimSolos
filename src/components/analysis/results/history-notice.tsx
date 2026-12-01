"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { AuthLink } from "@/components/auth/auth-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { HistoryStatus } from "@/server/analysis/record-interpretation";
import { resultNoticeFor, type ResultNotice } from "../history-notice-model";
import { useNoticeAudience } from "./use-notice-audience";

const texts = ptBR.history;

type HistoryNoticeProps = { historyStatus: HistoryStatus | null; overridesWarning: string | null; isPending: boolean };

/** The live region is always mounted: the notice is announced politely and focus stays put. */
export function HistoryNotice({ isPending, ...view }: HistoryNoticeProps) {
  const audience = useNoticeAudience();
  return (
    <div role="status" className="empty:sr-only">
      <NoticeContent notice={resultNoticeFor(view, audience, isPending)} />
    </div>
  );
}

function NoticeContent({ notice }: { notice: ResultNotice | null }) {
  if (notice === null) return null;
  if (notice.kind === "defaultRules") return <WarningNotice message={notice.text} />;
  if (notice.kind === "saved") return <SavedNotice />;
  if (notice.kind === "failed") return <WarningNotice message={texts.notice.failed} />;
  return <AccountNotice />;
}

function SavedNotice() {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm">
      <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
      <span>{texts.notice.saved}</span>
      <Link href="/history" className="inline-flex min-h-10 items-center font-medium text-primary underline underline-offset-4 md:min-h-8">
        {texts.notice.savedLink}
      </Link>
    </p>
  );
}

/** `note` instead of the Alert default, which would interrupt: the region around it is polite. */
function WarningNotice({ message }: { message: string }) {
  return (
    <Alert role="note" variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function AccountNotice() {
  return (
    <Alert role="note">
      <Info aria-hidden="true" />
      <AlertDescription>
        <span>{texts.notice.account}</span>
        <span className="flex flex-wrap gap-x-4">
          <AuthLink href={AUTH_ROUTES.register}>{texts.register}</AuthLink>
          <AuthLink href={AUTH_ROUTES.login}>{texts.signIn}</AuthLink>
        </span>
      </AlertDescription>
    </Alert>
  );
}
