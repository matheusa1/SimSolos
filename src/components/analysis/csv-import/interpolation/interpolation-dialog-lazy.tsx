"use client";

import dynamic from "next/dynamic";
import { ptBR } from "@/i18n/pt-BR";

/** InterpolationDialog loaded only on the client: MapLibre needs the browser. */
export const InterpolationDialogLazy = dynamic(() => import("./interpolation-dialog").then((module) => module.InterpolationDialog), {
  ssr: false,
  loading: () => (
    <div role="status" className="sr-only">
      {ptBR.csvImport.samples.plot.loading}
    </div>
  ),
});
