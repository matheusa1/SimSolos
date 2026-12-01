"use client";

import { useState } from "react";
import { canReleaseAddress, holdScreen, nextScreen, releaseAddress, type ScreenRender } from "./held-screen";

const PLAIN_ADDRESS = "/analysis";

/** Keeps the open screen across server renders and takes the analysis out of the address once closed. */
export function useHeldScreen(render: ScreenRender) {
  const [held, setHeld] = useState(() => holdScreen(render));
  const screen = nextScreen(held, render);
  // Adjusting state during render is how React derives it from the previous one.
  if (screen !== held) setHeld(screen);

  const closeSaved = () => {
    if (!canReleaseAddress(screen)) return;
    // Next.js syncs its router with the native call, without loading the page again.
    window.history.replaceState(null, "", PLAIN_ADDRESS);
    setHeld(releaseAddress);
  };

  return { screen, closeSaved };
}
