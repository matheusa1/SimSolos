export type SnapshotCell<T> = {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
};

/** One immutable value with subscribers, the base of the external stores read by `useSyncExternalStore`. */
export function createSnapshotCell<T>(initial: T): SnapshotCell<T> {
  const listeners = new Set<() => void>();
  let value = initial;
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Resolves with the value once `isDone` holds, or with whatever it is when `ms` elapse. */
export function waitFor<T>(cell: Pick<SnapshotCell<T>, "get" | "subscribe">, isDone: (value: T) => boolean, ms: number): Promise<T> {
  return new Promise((resolve) => {
    if (isDone(cell.get())) return resolve(cell.get());
    const finish = () => {
      clearTimeout(timer);
      unsubscribe();
      resolve(cell.get());
    };
    const unsubscribe = cell.subscribe(() => isDone(cell.get()) && finish());
    const timer = setTimeout(finish, ms);
  });
}
