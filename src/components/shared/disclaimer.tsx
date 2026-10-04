import { AlertTriangle, CircleHelp, FlaskConical, Info, type LucideIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";

export type DisclaimerKind = keyof typeof ptBR.common.disclaimers;

export type DisclaimerProps = {
  kind: DisclaimerKind;
};

const iconByKind: Record<DisclaimerKind, LucideIcon> = {
  support: Info,
  scenario: FlaskConical,
  gypsum: AlertTriangle,
  nonClassifiable: CircleHelp,
};

/** Static notice: uses role="note" instead of the Alert default "alert" so it is not announced as urgent. */
export function Disclaimer({ kind }: DisclaimerProps) {
  const Icon = iconByKind[kind];
  const content = ptBR.common.disclaimers[kind];

  return (
    <Alert role="note">
      <Icon aria-hidden="true" />
      <AlertTitle>{content.title}</AlertTitle>
      <AlertDescription>{content.text}</AlertDescription>
    </Alert>
  );
}
