"use client";

import { useCallback, useState } from "react";

/** Text of the screen's live region; a repeated message is altered so it is read again. */
export function useAnnouncer() {
  const [message, setMessage] = useState("");
  const announce = useCallback((next: string) => {
    setMessage((current) => (current === next ? `${next}\u00a0` : next));
  }, []);
  return { message, announce };
}
