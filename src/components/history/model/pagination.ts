import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";

const HISTORY_ROUTE = "/history";

export function historyHref(page: number): string {
  if (page <= 1) return HISTORY_ROUTE;
  return `${HISTORY_ROUTE}?page=${page}`;
}

const LATER_PAGE = /^([2-9]|[1-9]\d+)$/;

/** Names the page, so moving between pages changes the title that is announced. */
export function historyTitle(rawPage: unknown): string {
  if (typeof rawPage !== "string" || !LATER_PAGE.test(rawPage)) return ptBR.history.title;
  return fillTemplate(ptBR.history.pageTitle, { page: rawPage });
}

export type PaginationView = {
  position: string;
  previousHref: string | null;
  nextHref: string | null;
  previousPage: number | null;
  nextPage: number | null;
};

export function paginationView(page: number, totalPages: number): PaginationView | null {
  if (totalPages <= 1) return null;
  return {
    position: fillTemplate(ptBR.history.pagination.position, { page, total: totalPages }),
    previousHref: page > 1 ? historyHref(page - 1) : null,
    nextHref: page < totalPages ? historyHref(page + 1) : null,
    previousPage: page > 1 ? page - 1 : null,
    nextPage: page < totalPages ? page + 1 : null,
  };
}

/** Where to send an address whose `page` is not the one shown (listing clamps it); null to keep it. */
export function canonicalRedirect(rawPage: unknown, shownPage: number): string | null {
  if (rawPage === undefined || rawPage === String(shownPage)) return null;
  return historyHref(shownPage);
}

/** Deleting the only item of a later page would leave it empty: go to the previous one. */
export function pageAfterDelete(page: number, itemCount: number): string | null {
  if (page <= 1 || itemCount > 1) return null;
  return historyHref(page - 1);
}

/** Same rule as `pageAfterDelete`, answering with the page number. */
export function pageBeforeDelete(page: number, itemCount: number): number | null {
  if (page <= 1 || itemCount > 1) return null;
  return page - 1;
}
