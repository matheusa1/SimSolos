"use client";

import { ptBR } from "@/i18n/pt-BR";
import type { Sample } from "../model/sample-types";
import { LoadFailed } from "../plot/plot-body";
import { InterpolationContent } from "./interpolation-content";
import type { InterpolationApi } from "./use-interpolation-dialog";

type BodyProps = { propertyName: string; samples: Sample[]; api: InterpolationApi };

/** Loading, failure, no-elements and ready states of the dialog body. */
export function InterpolationBody({ propertyName, samples, api }: BodyProps) {
  const { geometry, element, interpolation } = api;
  if (geometry === "loading") return <p role="status" className="text-sm text-muted-foreground">{ptBR.csvImport.samples.plot.loading}</p>;
  if (geometry === "failed") return <LoadFailed onRetry={api.retry} />;
  if (element === null || interpolation === null) return <p role="status" className="text-sm">{ptBR.interpolation.noElements}</p>;
  return (
    <InterpolationContent
      ring={api.ring}
      propertyName={propertyName}
      samples={samples}
      elements={api.elements}
      element={element}
      interpolation={interpolation}
      warning={api.warning}
      onChoose={api.choose}
    />
  );
}
