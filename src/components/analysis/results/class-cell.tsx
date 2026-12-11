import { ClassBadge } from "@/components/shared/class-badge";
import { ptBR } from "@/i18n/pt-BR";
import type { ClassRef } from "@/server/analysis/interpret-analysis";

/** Badge for a class reference; an em dash when the attribute has no classification. */
export function ClassCell({ classRef }: { classRef: ClassRef | null }) {
  if (classRef === null) {
    return <span className="text-muted-foreground">{ptBR.analysis.results.emptyValue}</span>;
  }
  return <ClassBadge classKey={classRef.classKey} status={classRef.status} showAttentionText />;
}
