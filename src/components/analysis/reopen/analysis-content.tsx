"use client";

import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { AnalysisView } from "../analysis-view";
import type { ScreenRender } from "./held-screen";
import { AnalysisNotFound, ReopenInvite } from "./reopen-message";
import type { AnalysisPageState } from "./page-state";
import type { SamplingPageState } from "./sampling-page-state";
import { SamplingUnavailableNotice, UnavailableNotice } from "./unavailable-notice";
import { useHeldScreen } from "./use-held-screen";
import { blankViewState } from "./view-state";

type AnalysisContentProps = ScreenRender & { sampling: SamplingPageState; defaults: DefaultCorrectionConfig };

/**
 * The `key` resets the view state only when another screen takes over. The sampling is not part of
 * the held screen: asking for another one keeps the screen and lets it confirm the replacement (CA06).
 */
export function AnalysisContent({ address, state, sampling, defaults }: AnalysisContentProps) {
  const { screen, closeSaved } = useHeldScreen({ address, state });
  const shared = { sampling, defaults, onCloseSaved: closeSaved };
  return <Screen key={screen.generation} state={screen.state} {...shared} />;
}

type ScreenProps = {
  state: AnalysisPageState;
  sampling: SamplingPageState;
  defaults: DefaultCorrectionConfig;
  onCloseSaved: () => void;
};

function Screen({ state, sampling, defaults, onCloseSaved }: ScreenProps) {
  if (state.kind === "notFound") return <AnalysisNotFound />;
  if (state.kind === "invite") return <ReopenInvite />;
  const initial = state.kind === "reopened" ? state.initial : blankViewState(defaults);
  return (
    <AnalysisView
      defaults={defaults}
      initial={initial}
      sampling={sampling}
      loadNotice={<LoadNotices state={state} sampling={sampling} />}
      onCloseSaved={onCloseSaved}
    />
  );
}

function LoadNotices({ state, sampling }: Pick<ScreenProps, "state" | "sampling">) {
  return (
    <>
      <UnavailableNotice shown={state.kind === "unavailable"} />
      <SamplingUnavailableNotice shown={sampling.kind === "unavailable"} />
    </>
  );
}
