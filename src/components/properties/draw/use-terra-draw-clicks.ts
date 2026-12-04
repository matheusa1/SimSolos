"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, type RefObject } from "react";
import { TerraDraw, TerraDrawPointMode } from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import { useMap } from "@/components/ui/map";
import { stopCaptureSafely } from "./capture-teardown";
import { featureToVertex } from "../model/feature-to-vertex";
import type { Position } from "../model/geo-types";

const CAPTURE_MODE = "point";
const IDLE_MODE = "static";

type CaptureCallbacks = { onVertex: (vertex: Position) => void; enabled: boolean };

function createPointDraw(map: MapLibreMap): TerraDraw {
  return new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [new TerraDrawPointMode({ editable: false })],
  });
}

/**
 * Starts terra-draw in point mode only to capture clicks/taps (static mode when
 * disabled). Each captured point is removed right away and handed to `onVertex`:
 * DrawState stays the single source of truth. Returns the cleanup, which never
 * throws even when the map was already removed in the same unmount.
 */
export function attachVertexCapture(map: MapLibreMap, latest: RefObject<CaptureCallbacks>): () => void {
  const draw = createPointDraw(map);
  const handleFinish = (id: string | number) => {
    const vertex = featureToVertex(draw.getSnapshotFeature(id));
    draw.removeFeatures([id]);
    if (vertex && latest.current.enabled) latest.current.onVertex(vertex);
  };
  draw.start();
  draw.setMode(latest.current.enabled ? CAPTURE_MODE : IDLE_MODE);
  draw.on("finish", handleFinish);
  return () => {
    draw.off("finish", handleFinish);
    stopCaptureSafely(draw);
  };
}

/** Map child hook: clicks/taps become vertices while `enabled`. */
export function useTerraDrawClicks(onVertex: (vertex: Position) => void, enabled: boolean) {
  const { map, isLoaded } = useMap();
  const latest = useRef<CaptureCallbacks>({ onVertex, enabled });

  useEffect(() => {
    latest.current = { onVertex, enabled };
  }, [onVertex, enabled]);

  useEffect(() => {
    if (!map || !isLoaded) return;
    return attachVertexCapture(map, latest);
  }, [map, isLoaded, enabled]);
}
