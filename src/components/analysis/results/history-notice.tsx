"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { AuthLink } from "@/components/auth/auth-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { HistoryStatus } from "@/server/analysis/record-interpretation";
import { historyNoticeFor, type HistoryNoticeKind } from "../history-notice-model";
import { useNoticeAudience } from "./use-notice-audience";

const texts = ptBR.history;

/** The live region is always mounted: the notice is announced politely and focus stays put. */
export function HistoryNotice({ status, isPending }: { status: HistoryStatus | null; isPending: boolean }) {
  const audience = useNoticeAudience();
  return (
    <div role="status" className="empty:sr-only">
      <NoticeContent kind={historyNoticeFor(status, audience, isPending)} />
    </div>
  );
}

function NoticeContent({ kind }: { kind: HistoryNoticeKind | null }) {
  if (kind === null) return null;
  if (kind === "saved") return <SavedNotice />;
  if (kind === "failed") return <FailedNotice />;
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
function FailedNotice() {
  return (
    <Alert role="note" variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription>{texts.notice.failed}</AlertDescription>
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
