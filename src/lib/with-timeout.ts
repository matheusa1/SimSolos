/**
 * Settles with `fallback` when `work` takes longer than `ms`; the timer is always cleared.
 * A rejection of `work` before the timeout rejects the result; one after it is ignored (still handled).
 */
export function withTimeout<T>(work: Promise<T>, ms: number, fallback: T, onTimeout?: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      onTimeout?.();
      resolve(fallback);
    }, ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
