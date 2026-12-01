"use client";

import { useCallback, useRef, useState } from "react";
import { loadHistoryPageAction } from "@/server/history/actions";
import { closeLoad, failed, fetchPage, loaded, openLoad, reloadFrom, type HistoryLoad } from "./model/history-load";

/** The drawer data: loaded by handlers, never by an effect; late answers of old requests are dropped. */
export function useHistoryData() {
  const [load, setLoad] = useState<HistoryLoad>(closeLoad);
  const latest = useRef(0);
  const requested = useRef(1);

  const request = useCallback(async (page: number) => {
    const ticket = ++latest.current;
    requested.current = page;
    const state = await fetchPage(loadHistoryPageAction, page);
    if (ticket !== latest.current) return;
    setLoad((previous) => (state ? loaded(state) : failed(previous)));
  }, []);

  const start = useCallback(() => {
    setLoad(openLoad());
    void request(1);
  }, [request]);
  const goToPage = useCallback(
    (page: number) => {
      setLoad((previous) => reloadFrom(previous, page));
      void request(page);
    },
    [request],
  );
  const reload = useCallback((page: number | null) => goToPage(page ?? load.page), [goToPage, load.page]);
  const retry = useCallback(() => goToPage(requested.current), [goToPage]);
  /**
   * Drops any answer still on its way. The content stays, so the panel is not emptied during the exit
   * animation; the next `start()` clears it through `openLoad()`.
   */
  const close = useCallback(() => {
    latest.current++;
  }, []);

  return { load, start, goToPage, reload, retry, close };
}
