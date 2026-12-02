import { Loader2 } from "lucide-react";
import { ptBR } from "@/i18n/pt-BR";
import type { LinkLoad } from "./model/property-link";
import { CreatePropertyAction, RefreshAction, SignInAction } from "./property-link-actions";
import { PropertyLinkNotice } from "./property-link-notice";
import { PropertyLinkOptions } from "./property-link-options";
import type { PropertyLink } from "./use-property-link";

const texts = ptBR.properties.link;
type PanelProps = { link: PropertyLink };

function Loading() {
  return (
    <p aria-hidden="true" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      {texts.loading}
    </p>
  );
}

function SignIn() {
  return (
    <div className="flex flex-col gap-3">
      <PropertyLinkNotice>{texts.signInNotice}</PropertyLinkNotice>
      <div className="flex flex-col gap-2 sm:flex-row">
        <SignInAction />
      </div>
    </div>
  );
}

function Failed({ link }: PanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <PropertyLinkNotice variant="destructive">
        {texts.unavailable}
      </PropertyLinkNotice>
      <div className="flex flex-col gap-2 sm:flex-row">
        <RefreshAction onClick={link.open} label={texts.retry} />
      </div>
    </div>
  );
}

function Empty({ link }: PanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <PropertyLinkNotice>{texts.emptyNotice}</PropertyLinkNotice>
      <div className="flex flex-col gap-2 sm:flex-row">
        <CreatePropertyAction variant="default" />
        <RefreshAction onClick={link.open} label={texts.refreshAction} />
      </div>
    </div>
  );
}

function Loaded({ link }: PanelProps) {
  const { options, linked } = link.state;
  return (
    <div className="flex flex-col gap-3">
      <PropertyLinkOptions options={options} linked={linked} onChoose={link.choose} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <CreatePropertyAction variant="outline" />
        <RefreshAction onClick={link.open} label={texts.refreshAction} />
      </div>
    </div>
  );
}

const PANELS: Record<LinkLoad, (props: PanelProps) => React.ReactNode> = {
  idle: () => null,
  loading: Loading,
  ok: Loaded,
  empty: Empty,
  failed: Failed,
  signIn: SignIn,
};

/** What the load produced; announcements live in the separate status region, not here. */
export function PropertyLinkPanel({ link }: PanelProps) {
  const Panel = PANELS[link.state.load];
  return <Panel link={link} />;
}
