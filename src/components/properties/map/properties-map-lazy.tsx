"use client";

import dynamic from "next/dynamic";
import { ptBR } from "@/i18n/pt-BR";

/** PropertiesMap loaded only on the client: MapLibre needs the browser. */
export const PropertiesMapLazy = dynamic(() => import("./properties-map").then((module) => module.PropertiesMap), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-[min(24rem,60svh)] items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground lg:h-[36rem]">
      {ptBR.common.map.loading}
    </div>
  ),
});
