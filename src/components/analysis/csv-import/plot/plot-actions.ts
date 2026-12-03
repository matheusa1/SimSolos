import type { NudgeDirection, Position } from "./model/plot-geometry-types";
import type { MapProjection } from "./model/plot-nudge";
import { dropAt, nudge, removePlot, selectPlot, type PlotSession } from "./model/plot-session";

type Update = (change: (session: PlotSession) => PlotSession) => void;

/** The dialog's commands: each only forwards to a pure session function. `place` covers drop, move and "center of the map". */
export function plotActions(update: Update) {
  return {
    select: (id: string) => update((session) => selectPlot(session, id)),
    place: (id: string, point: Position) => update((session) => dropAt(session, id, point)),
    nudge: (id: string, direction: NudgeDirection, projection: MapProjection) => update((session) => nudge(session, id, direction, projection)),
    remove: (id: string) => update((session) => removePlot(session, id)),
  };
}
