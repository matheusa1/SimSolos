import { describe, expect, it } from "vitest";
import { createDrawCommands, createLatestDrawStore } from "./draw-commands";
import { addVertex, EMPTY_DRAW, type DrawState } from "./draw-state";
import type { Position } from "./geo-types";

const A: Position = [0, 0];
const B: Position = [0.01, 0];
const C: Position = [0.01, 0.01];

/** Store whose committed value only changes on "re-render", like React props. */
function deferredStore(initial: DrawState) {
  const emitted: DrawState[] = [];
  let latest = initial;
  const store = {
    get: () => latest,
    set: (next: DrawState) => {
      latest = next;
      emitted.push(next);
    },
  };
  return { store, emitted };
}

describe("createLatestDrawStore", () => {
  it("returns the value it was just set to and notifies onChange", () => {
    const changes: DrawState[] = [];
    const store = createLatestDrawStore(EMPTY_DRAW, (next) => changes.push(next));
    const next = addVertex(EMPTY_DRAW, A);
    store.set(next);
    expect(store.get()).toBe(next);
    expect(changes).toEqual([next]);
  });

  it("sync replaces the value and the onChange of a new render", () => {
    const store = createLatestDrawStore(EMPTY_DRAW, () => {});
    const changes: DrawState[] = [];
    const rendered = addVertex(EMPTY_DRAW, B);
    store.sync(rendered, (next) => changes.push(next));
    expect(store.get()).toBe(rendered);
    store.set(EMPTY_DRAW);
    expect(changes).toEqual([EMPTY_DRAW]);
  });
});

describe("createDrawCommands", () => {
  it("CA05: two taps before a re-render keep both vertices", () => {
    const { store, emitted } = deferredStore(EMPTY_DRAW);
    const commands = createDrawCommands(store);
    commands.addVertex(A);
    commands.addVertex(B);
    expect(emitted.at(-1)?.vertices).toEqual([A, B]);
  });

  it("CA05: undo, close and clear act on the latest state", () => {
    const { store, emitted } = deferredStore([A, B].reduce(addVertex, EMPTY_DRAW));
    const commands = createDrawCommands(store);
    commands.addVertex(C);
    commands.close();
    expect(emitted.at(-1)).toEqual({ vertices: [A, B, C], closed: true });
    commands.clear();
    expect(emitted.at(-1)).toEqual(EMPTY_DRAW);
  });

  it("CA05: undo after closing removes the last vertex and reopens a triangle", () => {
    const { store, emitted } = deferredStore([A, B, C].reduce(addVertex, EMPTY_DRAW));
    const commands = createDrawCommands(store);
    commands.close();
    commands.undo();
    expect(emitted.at(-1)).toEqual({ vertices: [A, B], closed: false });
  });

  it("CA05: undo removes the vertex just added", () => {
    const { store, emitted } = deferredStore(EMPTY_DRAW);
    const commands = createDrawCommands(store);
    commands.addVertex(A);
    commands.undo();
    expect(emitted.at(-1)?.vertices).toEqual([]);
  });
});
