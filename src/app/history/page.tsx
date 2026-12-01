import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HistoryContent } from "@/components/history/history-content";
import { historyPageState, type HistoryPageState } from "@/components/history/model/page-state";
import { canonicalRedirect, historyTitle } from "@/components/history/model/pagination";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { loadHistoryScreen } from "@/server/history/history-page";

const texts = ptBR.history;

type HistoryPageProps = { searchParams: Promise<{ page?: string | string[] }> };

export async function generateMetadata({ searchParams }: HistoryPageProps): Promise<Metadata> {
  const { page } = await searchParams;
  return { title: `${historyTitle(page)} — ${ptBR.common.appName}` };
}

function redirectToShownPage(rawPage: unknown, state: HistoryPageState) {
  if (state.kind !== "list") return;
  const href = canonicalRedirect(rawPage, state.page);
  if (href) redirect(href);
}

/** Dynamic: it reads the search params first, and the session only here, never in the layout (CA23). */
export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { page } = await searchParams;
  const state = historyPageState(await loadHistoryScreen(page));
  redirectToShownPage(page, state);

  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={texts.title} description={texts.description} />
        <HistoryContent state={state} />
      </div>
    </PageContainer>
  );
}
