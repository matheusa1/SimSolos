"use client";

import dynamic from "next/dynamic";
import { ptBR } from "@/i18n/pt-BR";

/** PolygonDrawMap loaded only on the client: MapLibre and terra-draw need the browser. */
export const PolygonDrawMapLazy = dynamic(
  () => import("./polygon-draw-map").then((module) => module.PolygonDrawMap),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground sm:min-h-72"
      >
        {ptBR.properties.map.loading}
      </div>
    ),
  },
);
