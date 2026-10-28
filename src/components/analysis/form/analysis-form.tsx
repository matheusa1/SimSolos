"use client";

import type { Ref } from "react";
import { Fragment } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NumberField } from "@/components/shared/number-field";
import { ptBR } from "@/i18n/pt-BR";
import { errorsAt } from "../analysis-errors-model";
import { analysisFieldSpecs, clayPercentFromTexture, stringifyNumber } from "../analysis-form-model";
import type { AnalysisViewState } from "../use-analysis-view";
import { AnalysisField } from "./analysis-field";
import { ConfigErrorSummary } from "./config-error-summary";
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
  const clayPercent = clayPercentFromTexture(view.values);
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          <h2 id={TITLE_ID}>{texts.title}</h2>
        </CardTitle>
        <CardDescription>{texts.hint}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          aria-labelledby={TITLE_ID}
          aria-busy={view.isPending}
          onSubmit={view.submit}
          className="flex flex-col gap-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {analysisFieldSpecs().map((spec) => (
              <Fragment key={spec.name}>
                <AnalysisField
                  idPrefix="analysis"
                  spec={spec}
                  value={view.values[spec.name]}
                  error={errorsAt(view.fieldErrors.input, spec.name)}
                  disabled={view.isPending}
                  onChange={(value) => view.setField(spec.name, value)}
                />
                {spec.name === "siltPercent" && (
                  <NumberField
                    id="analysis-calculated-clay"
                    name="calculatedClayPercent"
                    label={ptBR.analysis.form.fields.calculatedClayPercent}
                    unit={ptBR.common.units.percent}
                    hint={ptBR.analysis.form.fields.calculatedClayPercentHint}
                    value={clayPercent === null ? "" : stringifyNumber(clayPercent)}
                    onChange={() => undefined}
                    disabled
                  />
                )}
              </Fragment>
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
