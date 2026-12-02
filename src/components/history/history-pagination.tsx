import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ptBR } from "@/i18n/pt-BR";
import { paginationView } from "./model/pagination";

const texts = ptBR.history.pagination;

type HistoryPaginationProps = {
  page: number;
  totalPages: number;
  onNavigate: () => void;
  onPageChange: (page: number) => void;
};

type PageButtonProps = {
  target: number | null;
  onNavigate: () => void;
  onPageChange: (page: number) => void;
  placeholderClass?: string;
  "aria-label"?: string;
  children?: ReactNode;
};

export function HistoryPagination({ page, totalPages, onNavigate, onPageChange }: HistoryPaginationProps) {
  const view = paginationView(page, totalPages);
  if (!view) return null;
  const buttonProps = { onNavigate, onPageChange };
  return (
    <nav aria-label={texts.label} className="flex flex-wrap items-center justify-between gap-2">
      <p className="w-full text-center text-sm text-muted-foreground sm:order-2 sm:w-auto">{view.position}</p>
      <PreviousButton target={view.previousPage} {...buttonProps} />
      <NextButton target={view.nextPage} {...buttonProps} />
    </nav>
  );
}

/** An absent button keeps its place, so the other one does not move. */
function PageButton({ target, onNavigate, onPageChange, placeholderClass, children, ...rest }: PageButtonProps) {
  if (!target) return <span className={placeholderClass} />;
  const go = () => {
    onNavigate();
    onPageChange(target);
  };
  return (
    <Button variant="outline" onClick={go} className={cn("h-10 md:h-8", placeholderClass)} {...rest}>
      {children}
    </Button>
  );
}

function PreviousButton(props: PageButtonProps) {
  return (
    <PageButton {...props} aria-label={texts.previousLabel} placeholderClass="sm:order-1">
      <ChevronLeft aria-hidden="true" />
      {texts.previous}
    </PageButton>
  );
}

function NextButton(props: PageButtonProps) {
  return (
    <PageButton {...props} aria-label={texts.nextLabel} placeholderClass="sm:order-3">
      {texts.next}
      <ChevronRight aria-hidden="true" />
    </PageButton>
  );
}
