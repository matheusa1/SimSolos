import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";

export type PaginationView = {
  position: string;
  previousPage: number | null;
  nextPage: number | null;
};

export function paginationView(page: number, totalPages: number): PaginationView | null {
  if (totalPages <= 1) return null;
  return {
    position: fillTemplate(ptBR.history.pagination.position, { page, total: totalPages }),
    previousPage: page > 1 ? page - 1 : null,
    nextPage: page < totalPages ? page + 1 : null,
  };
}

/** Deleting the only item of a later page would leave it empty: go to the previous one. */
export function pageBeforeDelete(page: number, itemCount: number): number | null {
  if (page <= 1 || itemCount > 1) return null;
  return page - 1;
}
