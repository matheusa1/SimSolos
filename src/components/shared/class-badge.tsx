import { AlertTriangle, CheckCircle2, CircleDot, HelpCircle, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ptBR } from "@/i18n/pt-BR";
import type { ClassStatus } from "@/reference-data";
import { cn } from "@/lib/utils";
import { StatusTooltip } from "./status-tooltip";

export type ClassBadgeProps = {
  classKey: string | null;
  status: ClassStatus | null;
};

type StatusAppearance = {
  icon: LucideIcon;
  className: string;
  srText: string;
};

type AppearanceKey = ClassStatus | "unrated" | "notClassifiable";

const appearanceByKey: Record<AppearanceKey, StatusAppearance> = {
  attention: {
    icon: AlertTriangle,
    className: "border-transparent bg-warning text-warning-foreground",
    srText: ptBR.common.status.attention,
  },
  adequate: {
    icon: CheckCircle2,
    className: "border-transparent bg-success text-success-foreground",
    srText: ptBR.common.status.adequate,
  },
  /** Class known but status not provided by the caller (e.g. a trace step): neutral, no status claim. */
  unrated: {
    icon: CircleDot,
    className: "border-border text-foreground",
    srText: "",
  },
  notClassifiable: {
    icon: HelpCircle,
    className: "border-border text-muted-foreground",
    srText: "",
  },
};

function appearanceKey(classKey: string | null, status: ClassStatus | null): AppearanceKey {
  if (classKey === null) return "notClassifiable";
  return status ?? "unrated";
}

function classLabel(classKey: string | null): string {
  if (classKey === null) return ptBR.common.classes.notClassifiable;
  const classes: Record<string, string> = ptBR.common.classes;
  return classes[classKey] ?? classKey;
}

export function ClassBadge({ classKey, status }: ClassBadgeProps) {
  const appearance = appearanceByKey[appearanceKey(classKey, status)];
  const Icon = appearance.icon;
  const label = classLabel(classKey);

  return (
    <StatusTooltip status={status}>
      <Badge variant="outline" className={cn("h-auto whitespace-normal", appearance.className)}>
        <Icon aria-hidden="true" />
        <span>{label}</span>
        <StatusSrText text={appearance.srText} />
      </Badge>
    </StatusTooltip>
  );
}

function StatusSrText({ text }: { text: string }) {
  if (text === "") return null;
  return <span className="sr-only">{` (${text})`}</span>;
}
