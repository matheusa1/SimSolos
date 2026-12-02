"use client";

import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { AnalysisView } from "../analysis-view";
import type { ScreenRender } from "./held-screen";
import { AnalysisNotFound, ReopenInvite } from "./reopen-message";
import type { AnalysisPageState } from "./page-state";
import { UnavailableNotice } from "./unavailable-notice";
import { useHeldScreen } from "./use-held-screen";
import { blankViewState } from "./view-state";

type AnalysisContentProps = ScreenRender & { defaults: DefaultCorrectionConfig };

/** The `key` resets the view state only when another screen takes over. */
export function AnalysisContent({ address, state, defaults }: AnalysisContentProps) {
  const { screen, closeSaved } = useHeldScreen({ address, state });
  return <Screen key={screen.generation} state={screen.state} defaults={defaults} onCloseSaved={closeSaved} />;
}

type ScreenProps = { state: AnalysisPageState; defaults: DefaultCorrectionConfig; onCloseSaved: () => void };

function Screen({ state, defaults, onCloseSaved }: ScreenProps) {
  if (state.kind === "notFound") return <AnalysisNotFound />;
  if (state.kind === "invite") return <ReopenInvite />;
  const initial = state.kind === "reopened" ? state.initial : blankViewState(defaults);
  return (
    <AnalysisView
      defaults={defaults}
      initial={initial}
      loadNotice={<UnavailableNotice shown={state.kind === "unavailable"} />}
      onCloseSaved={onCloseSaved}
    />
  );
}
