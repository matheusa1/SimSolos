"use client";

import dynamic from "next/dynamic";
import { ptBR } from "@/i18n/pt-BR";

/** PlotDialog loaded only on the client: MapLibre needs the browser. */
export const PlotDialogLazy = dynamic(() => import("./plot-dialog").then((module) => module.PlotDialog), {
  ssr: false,
  loading: () => (
    <div role="status" className="sr-only">
      {ptBR.csvImport.samples.plot.loading}
    </div>
  ),
});
