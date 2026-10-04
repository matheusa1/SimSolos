import { AlertTriangle, CheckCircle2, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { ReviewState } from "./references-view-model";

type ReviewAppearance = { icon: LucideIcon; className: string; label: string };

const appearanceByState: Record<ReviewState, ReviewAppearance> = {
  pending: {
    icon: AlertTriangle,
    className: "bg-warning text-warning-foreground",
    label: ptBR.references.review.pending,
  },
  stoichiometric: {
    icon: CheckCircle2,
    className: "bg-success text-success-foreground",
    label: ptBR.references.review.stoichiometric,
  },
};

export function ReviewBadge({ state }: { state: ReviewState }) {
  const appearance = appearanceByState[state];
  const Icon = appearance.icon;

  return (
    <Badge className={cn("h-auto whitespace-normal", appearance.className)}>
      <Icon aria-hidden="true" />
      {appearance.label}
    </Badge>
  );
}
