import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";

const OPTIONS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

/** Date and time in pt-BR. Without `timeZone` it uses the runtime's, which in the browser is the viewer's. */
export function interpretedAtText(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("pt-BR", { ...OPTIONS, timeZone }).format(new Date(iso));
}

/** Until the page runs in the browser the viewer's zone is unknown, so the date is given in UTC and says so. */
export function shownInterpretedAt(iso: string, inViewerZone: boolean): string {
  if (inViewerZone) return interpretedAtText(iso);
  return fillTemplate(ptBR.history.utcSuffix, { date: interpretedAtText(iso, "UTC") });
}
