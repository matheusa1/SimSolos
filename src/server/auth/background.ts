import { after } from "next/server";
import type { BackgroundRunner } from "./email-callbacks";

/**
 * Keeps the task alive after the response is sent. Outside a request scope (scripts, tests) the
 * already started task simply keeps running; it is never awaited on the request path.
 */
export const runAfterResponse: BackgroundRunner = (task) => {
  try {
    after(task);
  } catch {
    // No request scope: nothing to extend.
  }
};
