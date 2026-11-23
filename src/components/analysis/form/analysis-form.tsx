"use client";

import type { Ref } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { errorsAt } from "../analysis-errors-model";
import { analysisFieldSpecs } from "../analysis-form-model";
import type { AnalysisViewState } from "../use-analysis-view";
import { AnalysisField } from "./analysis-field";
import { ConfigErrorSummary } from "./config-error-summary";
import { AverageNotice } from "./average-notice";
import { FormActions } from "./form-actions";
import { InputErrorSummary } from "./input-error-summary";

const texts = ptBR.analysis.form;

const TITLE_ID = "analysis-form-title";

type AnalysisFormProps = {
  view: AnalysisViewState;
  inputSummaryRef: Ref<HTMLDivElement>;
  configSummaryRef: Ref<HTMLDivElement>;
};

/** "Dados do laudo": report fields, error summaries and actions; stays visible after a result. */
export function AnalysisForm({ view, inputSummaryRef, configSummaryRef }: AnalysisFormProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          <h2 id={TITLE_ID}>{texts.title}</h2>
        </CardTitle>
        <CardDescription>{texts.hint}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AverageNotice active={Boolean(view.samples.model?.average.active)} />
        <form
          noValidate
          aria-labelledby={TITLE_ID}
          aria-busy={view.isPending}
          onSubmit={view.submit}
          className="flex flex-col gap-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {analysisFieldSpecs(view.values.clayPercent).map((spec) => (
              <AnalysisField
                key={spec.name}
                idPrefix="analysis"
                spec={spec}
                value={view.values[spec.name]}
                error={errorsAt(view.fieldErrors.input, spec.name)}
                disabled={view.isPending || view.samples.model?.average.active}
                calculated={view.samples.calculatedFields.includes(spec.name)}
                onChange={(value) => view.setField(spec.name, value)}
              />
            ))}
          </div>
          <InputErrorSummary ref={inputSummaryRef} fieldErrors={view.fieldErrors} />
          <ConfigErrorSummary
            ref={configSummaryRef}
            fieldErrors={view.fieldErrors}
            onOpenConfig={view.configDialog.open}
          />
          <FormActions isPending={view.isPending} onReset={view.reset} />
        </form>
      </CardContent>
    </Card>
  );
}
