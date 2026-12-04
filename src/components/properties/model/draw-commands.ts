import { addVertex, clearDraw, closeDraw, undoVertex, type DrawState } from "./draw-state";
import type { Position } from "./geo-types";

/** Latest DrawState holder; `set` must make `get` return `next` right away. */
export type DrawStore = {
  get: () => DrawState;
  set: (next: DrawState) => void;
};

export type LatestDrawStore = DrawStore & {
  /** Called after each render with the committed value and handler. */
  sync: (value: DrawState, onChange: (next: DrawState) => void) => void;
};

/** Holds the latest DrawState between renders; `set` updates it and notifies right away. */
export function createLatestDrawStore(initial: DrawState, onChange: (next: DrawState) => void): LatestDrawStore {
  let value = initial;
  let notify = onChange;
  return {
    get: () => value,
    set: (next) => {
      value = next;
      notify(next);
    },
    sync: (nextValue, nextOnChange) => {
      value = nextValue;
      notify = nextOnChange;
    },
  };
}

export type DrawCommands = {
  addVertex: (vertex: Position) => void;
  undo: () => void;
  clear: () => void;
  close: () => void;
};

/**
 * DrawState transitions applied to the latest state, so two events fired
 * before a re-render (e.g. two quick taps) never overwrite each other.
 */
export function createDrawCommands(store: DrawStore): DrawCommands {
  const apply = (transition: (state: DrawState) => DrawState) => store.set(transition(store.get()));
  return {
    addVertex: (vertex) => apply((state) => addVertex(state, vertex)),
    undo: () => apply(undoVertex),
    clear: () => apply(clearDraw),
    close: () => apply(closeDraw),
  };
}
