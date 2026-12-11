import { ptBR } from "@/i18n/pt-BR";
import type { ClassStatus } from "@/reference-data";
import { StatusTooltip } from "./status-tooltip";

export type ClassBadgeProps = {
  classKey: string | null;
  status: ClassStatus | null;
};

function classLabel(classKey: string | null): string {
  if (classKey === null) return ptBR.common.classes.notClassifiable;
  const classes: Record<string, string> = ptBR.common.classes;
  return classes[classKey] ?? classKey;
}

export function ClassBadge({ classKey, status }: ClassBadgeProps) {
  const label = classLabel(classKey);
  const statusText = status === null ? "" : ptBR.common.status[status];

  return (
    <StatusTooltip status={status}>
      <span className="font-semibold">
        {label}
        <StatusSrText text={statusText} />
      </span>
    </StatusTooltip>
  );
}

function StatusSrText({ text }: { text: string }) {
  if (text === "") return null;
  return <span className="sr-only">{` (${text})`}</span>;
}
