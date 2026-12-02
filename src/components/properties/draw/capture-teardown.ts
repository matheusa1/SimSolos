/**
 * Stops terra-draw without ever throwing during unmount.
 *
 * React may run the <Map> cleanup (map.remove(), which drops the style and its
 * sources) before this child's cleanup. terra-draw's stop() first removes its
 * DOM listeners and cancels its pending render frame, then clears its MapLibre
 * sources with setData — which throws on a removed map. stop() is still called
 * so the first part runs; the error from the second part is expected and has
 * nothing left to clean, so it is swallowed here and only here.
 */
export function stopCaptureSafely(draw: { stop: () => void }): void {
  try {
    draw.stop();
  } catch {
    // Map already removed in the same unmount; see above.
  }
}
