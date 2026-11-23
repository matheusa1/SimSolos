"use client";

import { useEffect, useState } from "react";

/** Text that appears one render after mount, so a live region already in the page announces it. */
export function useAnnouncement(text: string): string {
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(text), 0);
    return () => clearTimeout(timer);
  }, [text]);
  return announced;
}
