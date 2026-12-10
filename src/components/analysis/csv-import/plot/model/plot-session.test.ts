import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../../analysis-form-model";
import type { Sample } from "../../model/sample-types";
import { createSamplesState } from "../../model/samples-state";
import { confirmPlotDraft } from "../../model/plot-draft";
import type { Position } from "./plot-geometry-types";
import { dropAt, finishLoad, nudge, openSession, placedCount, removePlot, selectPlot, startLoad, trayItems } from "./plot-session";

const RING: Position[] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const sample = (id: string, location: Sample["location"] = null): Sample => ({
  id, name: `Talhão ${id}`, values: initialAnalysisValues(), origin: "csv", calculated: [], status: "ok", location,
});
const state = createSamplesState([sample("a"), sample("b", { lng: 5, lat: 5 })])!;
// 1 screen pixel per 0.1 degree
const projection = {
  project: ([lng, lat]: Position) => ({ x: lng * 10, y: -lat * 10 }),
  unproject: ([x, y]: [number, number]) => ({ lng: x / 10, lat: -y / 10 }),
};
const ready = () => finishLoad(startLoad(openSession(state)), { ok: true, ring: RING });

describe("plot session", () => {
  it("opens with the saved positions, loading and nothing selected", () => {
    const session = openSession(state);
    expect(session).toMatchObject({ selectedId: null, geometry: "loading", warning: false });
    expect(session.draft).toEqual({ a: null, b: { lng: 5, lat: 5 } });
  });

  it("CA02: selecting announces the plot", () => {
    const session = selectPlot(openSession(state), "a");
    expect(session.selectedId).toBe("a");
    expect(session.status).toBe("Talhão a selecionado");
  });

  it("CA03: a drop inside places the plot and announces it", () => {
    const session = dropAt(ready(), "a", [2, 3]);
    expect(session.draft.a).toEqual({ lng: 2, lat: 3 });
    expect(session.status).toBe("Talhão a posicionado dentro da propriedade");
    expect(session.warning).toBe(false);
  });

  it("CA04: a drop outside keeps the plot pending and warns", () => {
    const session = dropAt(ready(), "a", [20, 3]);
    expect(session.draft.a).toBeNull();
    expect(session.warning).toBe(true);
    expect(session.status).toBe("Talhão a não foi posicionado: o ponto deve ficar dentro da propriedade");
  });

  it("CA05: moving a placed plot inside announces moved", () => {
    const session = dropAt(ready(), "b", [1, 1]);
    expect(session.draft.b).toEqual({ lng: 1, lat: 1 });
    expect(session.status).toBe("Talhão b movido");
  });

  it("CA05: moving a placed plot outside keeps the previous position", () => {
    const session = dropAt(ready(), "b", [-1, 1]);
    expect(session.draft.b).toEqual({ lng: 5, lat: 5 });
    expect(session.warning).toBe(true);
  });

  it("accepts a point on the border", () => {
    expect(dropAt(ready(), "a", [0, 5]).draft.a).toEqual({ lng: 0, lat: 5 });
  });

  it("a valid action clears the previous warning", () => {
    const warned = dropAt(ready(), "a", [20, 3]);
    expect(dropAt(warned, "a", [1, 1]).warning).toBe(false);
  });

  it("CA06: places at the map center when inside, refuses when outside", () => {
    expect(dropAt(ready(), "a", [5, 5]).draft.a).toEqual({ lng: 5, lat: 5 });
    const outside = dropAt(ready(), "a", [50, 5]);
    expect(outside.draft.a).toBeNull();
    expect(outside.warning).toBe(true);
  });

  it("CA07: nudges a placed plot and stops at the border", () => {
    const moved = nudge(ready(), "b", "right", projection);
    expect(moved.draft.b!.lng).toBeGreaterThan(5);
    const edge = dropAt(ready(), "b", [10, 5]);
    const blocked = nudge(edge, "b", "right", projection);
    expect(blocked.draft.b).toEqual({ lng: 10, lat: 5 });
    expect(blocked.warning).toBe(true);
  });

  it("nudging a pending plot does nothing", () => {
    const session = openSession(state);
    expect(nudge(session, "a", "up", projection)).toEqual(session);
  });

  it("removing returns the plot to pending and announces it", () => {
    const session = removePlot(openSession(state), "b");
    expect(session.draft.b).toBeNull();
    expect(session.status).toBe("Posição de Talhão b removida");
  });

  it("lists the tray in sample order with the placed flag", () => {
    const session = dropAt(ready(), "a", [1, 1]);
    expect(trayItems(state, session)).toEqual([
      { id: "a", name: "Talhão a", placed: true },
      { id: "b", name: "Talhão b", placed: true },
    ]);
    expect(trayItems(state, removePlot(session, "a"))[0]?.placed).toBe(false);
  });

  it("CA15: records the geometry outcome and goes back to loading on retry", () => {
    const failed = finishLoad(openSession(state), { ok: false });
    expect(failed).toMatchObject({ geometry: "failed", ring: [] });
    expect(startLoad(failed).geometry).toBe("loading");
  });

  it("never validates against the ring of another property while loading", () => {
    const loading = startLoad(ready());
    expect(loading.ring).toEqual([]);
    expect(dropAt(loading, "a", [2, 3]).draft.a).toBeNull();
    expect(nudge(dropAt(ready(), "a", [2, 3]), "a", "up", projection).draft.a).not.toBeNull();
  });

  it("ignores placements while the geometry failed, without a misleading outside warning", () => {
    const failed = finishLoad(openSession(state), { ok: false });
    const after = dropAt(failed, "a", [2, 3]);
    expect(after).toBe(failed);
  });

  it("cancelling leaves the samples untouched (the draft is only applied on confirm)", () => {
    dropAt(ready(), "a", [1, 1]);
    expect(state.samples[0]?.location).toBeNull();
    const applied = confirmPlotDraft(state, dropAt(ready(), "a", [1, 1]).draft);
    expect(applied.samples[0]?.location).toEqual({ lng: 1, lat: 1 });
  });

  it("CA15: every announcement bumps the revision, so a repeated message is announced again", () => {
    const first = dropAt(ready(), "a", [20, 3]);
    const second = dropAt(first, "a", [20, 3]);
    expect(second.status).toBe(first.status);
    expect(second.revision).toBeGreaterThan(first.revision);
  });

  it.each(["some selected text", "constructor"])("ignores a drop whose id is not a plot: %s", (id) => {
    const session = ready();
    expect(dropAt(session, id, [1, 1])).toBe(session);
  });

  it("counts the placed plots of the draft", () => {
    expect(placedCount(openSession(state))).toBe(1);
    expect(placedCount(dropAt(ready(), "a", [1, 1]))).toBe(2);
  });
});
