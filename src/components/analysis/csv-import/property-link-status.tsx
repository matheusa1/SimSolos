import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { announcementOf, type LinkAnnouncement } from "./model/property-link-feedback";
import type { LinkState } from "./model/property-link";

const texts = ptBR.properties.link;

const MESSAGES: Record<LinkAnnouncement["kind"], (name: string) => string> = {
  loading: () => texts.loading,
  loaded: () => texts.loaded,
  chosen: (name) => fillTemplate(texts.chosen, { name }),
  removed: () => texts.removed,
};

function messageOf(state: LinkState): string {
  const announcement = announcementOf(state);
  if (!announcement) return "";
  return MESSAGES[announcement.kind](announcement.name);
}

/** The only live region: always mounted and with no controls inside. */
export function PropertyLinkStatus({ state }: { state: LinkState }) {
  return (
    <p role="status" className="sr-only">
      {messageOf(state)}
    </p>
  );
}
