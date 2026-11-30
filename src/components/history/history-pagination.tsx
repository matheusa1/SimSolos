import { ChevronLeft, ChevronRight } from "lucide-react";
import { ptBR } from "@/i18n/pt-BR";
import { HistoryLink } from "./history-link";
import { paginationView } from "./model/pagination";

const texts = ptBR.history.pagination;

type HistoryPaginationProps = { page: number; totalPages: number; onNavigate: () => void };

type PageLinkProps = { href: string | null; onNavigate: () => void };

export function HistoryPagination({ page, totalPages, onNavigate }: HistoryPaginationProps) {
  const view = paginationView(page, totalPages);
  if (!view) return null;
  return (
    <nav aria-label={texts.label} className="flex flex-wrap items-center justify-between gap-2">
      <p className="w-full text-center text-sm text-muted-foreground sm:order-2 sm:w-auto">{view.position}</p>
      <PreviousLink href={view.previousHref} onNavigate={onNavigate} />
      <NextLink href={view.nextHref} onNavigate={onNavigate} />
    </nav>
  );
}

/** An absent link keeps its place, so the other one does not move. */
function PreviousLink({ href, onNavigate }: PageLinkProps) {
  if (!href) return <span className="sm:order-1" />;
  return (
    <HistoryLink href={href} onNavigate={onNavigate} variant="outline" aria-label={texts.previousLabel} className="sm:order-1">
      <ChevronLeft aria-hidden="true" />
      {texts.previous}
    </HistoryLink>
  );
}

function NextLink({ href, onNavigate }: PageLinkProps) {
  if (!href) return <span className="sm:order-3" />;
  return (
    <HistoryLink href={href} onNavigate={onNavigate} variant="outline" aria-label={texts.nextLabel} className="sm:order-3">
      {texts.next}
      <ChevronRight aria-hidden="true" />
    </HistoryLink>
  );
}
