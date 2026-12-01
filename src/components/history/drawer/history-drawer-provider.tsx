"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useHistoryData } from "../use-history-data";
import { HistoryDrawer } from "./history-drawer";
import { HistoryDrawerContext } from "./use-history-drawer";

export function HistoryDrawerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const { load, start, goToPage, reload, retry, close } = useHistoryData();

  const openHistory = useCallback(() => {
    setIsOpen(true);
    start();
  }, [start]);
  const closeHistory = useCallback(() => {
    setIsOpen(false);
    close();
  }, [close]);
  const controls = useMemo(() => ({ openHistory, closeHistory }), [openHistory, closeHistory]);

  return (
    <HistoryDrawerContext.Provider value={controls}>
      {children}
      <HistoryDrawer
        isOpen={isOpen}
        load={load}
        onClose={closeHistory}
        onRetry={retry}
        onReload={reload}
        onPageChange={goToPage}
      />
    </HistoryDrawerContext.Provider>
  );
}
