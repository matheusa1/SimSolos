"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import type { MapRef } from "@/components/ui/map";
import { createDrawCommands, createLatestDrawStore, type DrawCommands } from "../model/draw-commands";
import type { DrawState } from "../model/draw-state";

export type DrawActions = DrawCommands & { addCenterVertex: () => void };

/**
 * Binds the DrawState commands to the controlled `onChange`. The store keeps
 * the latest state between renders, so quick taps never use a stale value.
 */
export function useDrawActions(
  value: DrawState,
  onChange: (next: DrawState) => void,
  mapRef: RefObject<MapRef | null>,
): DrawActions {
  const [store] = useState(() => createLatestDrawStore(value, onChange));
  const [commands] = useState(() => createDrawCommands(store));
  useEffect(() => {
    store.sync(value, onChange);
  }, [store, value, onChange]);
  const addCenterVertex = useCallback(() => {
    const center = mapRef.current?.getCenter();
    if (center) commands.addVertex([center.lng, center.lat]);
  }, [commands, mapRef]);
  return useMemo(() => ({ ...commands, addCenterVertex }), [commands, addCenterVertex]);
}
