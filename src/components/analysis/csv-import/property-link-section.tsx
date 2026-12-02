import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { sectionMode, type SectionMode } from "./model/property-link";
import { PropertyLinkPanel } from "./property-link-panel";
import { PropertyLinkStatus } from "./property-link-status";
import { TALL_BUTTON } from "./property-link-styles";
import type { PropertyLink } from "./use-property-link";

const texts = ptBR.properties.link;
type Focus = { headingRef: RefObject<HTMLHeadingElement | null>; triggerRef: RefObject<HTMLButtonElement | null> };
type Props = { link: PropertyLink; triggerRef: Focus["triggerRef"] };

function LinkedSummary({ link, triggerRef }: Props) {
  const name = link.state.linked?.name ?? "";
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <p className="text-sm font-medium [overflow-wrap:anywhere] sm:min-w-0 sm:flex-1">{fillTemplate(texts.current, { name })}</p>
      <div className="flex flex-wrap gap-2">
        <Button ref={triggerRef} type="button" variant="outline" onClick={link.open} className={TALL_BUTTON}>
          {texts.change}
        </Button>
        <Button type="button" variant="ghost" onClick={link.remove} className={TALL_BUTTON}>
          {texts.remove}
        </Button>
      </div>
    </div>
  );
}

/** Stays focusable while the session loads, so focus is never lost; the hint is read to screen readers. */
function LinkButton({ link, triggerRef }: Props) {
  const hint = link.accountPending ? texts.checkingAccount : "";
  return (
    <Button
      ref={triggerRef}
      type="button"
      variant="outline"
      onClick={link.open}
      disabled={link.accountPending}
      focusableWhenDisabled
      className={`${TALL_BUTTON} self-start`}
    >
      {texts.button}
      <span className="sr-only">{hint}</span>
    </Button>
  );
}

function Closer({ link }: Props) {
  return (
    <Button type="button" variant="ghost" onClick={link.close} className={`${TALL_BUTTON} self-start`}>
      {texts.cancel}
    </Button>
  );
}

const Nothing = () => null;
const VIEWS: Record<SectionMode, (props: Props) => React.ReactNode> = { unlinked: LinkButton, linked: LinkedSummary, choosing: Nothing };
const CLOSERS: Record<SectionMode, (props: Props) => React.ReactNode> = { unlinked: Nothing, linked: Nothing, choosing: Closer };

/** Optional step of the conclusion: link the imported sampling to one of the user's properties. */
export function PropertyLinkSection({ link, headingRef, triggerRef }: Props & Focus) {
  const mode = sectionMode(link.state);
  const View = VIEWS[mode];
  const Close = CLOSERS[mode];
  return (
    <section aria-labelledby="property-link-title" className="flex flex-col gap-3 rounded-lg border p-3">
      <h4
        ref={headingRef}
        id="property-link-title"
        tabIndex={-1}
        className="rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {texts.title}
      </h4>
      <PropertyLinkStatus state={link.state} />
      <View link={link} triggerRef={triggerRef} />
      <PropertyLinkPanel link={link} />
      <Close link={link} triggerRef={triggerRef} />
    </section>
  );
}
