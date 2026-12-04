"use client";

import { useEffect } from "react";
import type { FeatureCollection } from "geojson";
import { useMap } from "@/components/ui/map";
import type { ColorScale } from "@/interpolation/color-scale";
import { removeSurface, syncSurface } from "./model/surface-layer-ops";

/** Keeps the surface layer in step with the data/scale, re-adding it after a style change. */
export function useSurfaceLayer(data: FeatureCollection, scale: ColorScale | null): void {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (!map || !isLoaded) return;
    const sync = () => syncSurface(map, data, scale);
    sync();
    map.on("style.load", sync);
    return () => {
      map.off("style.load", sync);
    };
  }, [map, isLoaded, data, scale]);

  useEffect(() => {
    if (!map) return;
    return () => removeSurface(map);
  }, [map]);
}
