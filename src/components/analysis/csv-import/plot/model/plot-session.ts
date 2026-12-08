import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { isPlottable } from "../../model/plot-eligibility";
import { openPlotDraft, placeInDraft, removeFromDraft, type PlotDraft } from "../../model/plot-draft";
import type { SamplesState } from "../../model/samples-state";
import type { NudgeDirection, Position } from "./plot-geometry-types";
import { nudgePoint, type MapProjection } from "./plot-nudge";
import { placementOutcome } from "./plot-placement";
import type { RingLoad } from "./plot-ring";

export type GeometryLoad = "loading" | "ok" | "failed";

export type PlotSession = {
  draft: PlotDraft;
  selectedId: string | null;
  geometry: GeometryLoad;
  /** Outer ring of the linked property; empty until `geometry` is "ok", so no other property's ring is ever used. */
  ring: Position[];
  /** Message for the live region. */
  status: string;
  /** Bumped by every announcement, so the same message twice in a row is still announced again. */
  revision: number;
  /** The last attempt fell outside the property. */
  warning: boolean;
  names: Record<string, string>;
};

const text = () => ptBR.csvImport.samples.plot;

export function openSession(state: SamplesState): PlotSession {
  const names = Object.fromEntries(state.samples.filter(isPlottable).map((sample) => [sample.id, sample.name]));
  return { draft: openPlotDraft(state), selectedId: null, geometry: "loading", ring: [], status: "", revision: 0, warning: false, names };
}

const say = (session: PlotSession, template: string, id: string, warning = false): PlotSession => ({
  ...session,
  warning,
  status: fillTemplate(template, { name: session.names[id] ?? "" }),
  revision: session.revision + 1,
});

/** A new (or retried) load drops the previous ring: nothing is validated against it meanwhile. */
export const startLoad = (session: PlotSession): PlotSession => ({ ...session, geometry: "loading", ring: [] });

export const finishLoad = (session: PlotSession, result: RingLoad): PlotSession =>
  result.ok ? { ...session, geometry: "ok", ring: result.ring } : { ...session, geometry: "failed", ring: [] };

export const selectPlot = (session: PlotSession, id: string): PlotSession =>
  say({ ...session, selectedId: id }, text().selected, id);

// Outside points never touch the draft: the plot stays where it was. Without the ring nothing is placed.
export function dropAt(session: PlotSession, id: string, point: Position): PlotSession {
  // A drop carries any dragged text, so only ids of this sampling's plots are accepted.
  if (session.geometry !== "ok" || !Object.hasOwn(session.names, id)) return session;
  const outcome = placementOutcome(point, session.ring);
  if (!outcome.ok) return say(session, text().announce.outside, id, true);
  const draft = placeInDraft(session.draft, id, { lng: point[0], lat: point[1] });
  const message = session.draft[id] ? text().announce.moved : text().announce.placed;
  return say({ ...session, draft }, message, id);
}

export function nudge(session: PlotSession, id: string, direction: NudgeDirection, projection: MapProjection): PlotSession {
  const current = session.draft[id];
  if (!current) return session;
  return dropAt(session, id, nudgePoint([current.lng, current.lat], direction, projection));
}

export const removePlot = (session: PlotSession, id: string): PlotSession =>
  say({ ...session, draft: removeFromDraft(session.draft, id) }, text().announce.removed, id);

export function trayItems(state: SamplesState, session: PlotSession) {
  const eligible = state.samples.filter(isPlottable);
  return eligible.map((sample) => ({ id: sample.id, name: sample.name, placed: Boolean(session.draft[sample.id]) }));
}

export const placedCount = (session: PlotSession): number => Object.values(session.draft).filter(Boolean).length;
