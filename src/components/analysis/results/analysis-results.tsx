import { CalculationTrace } from "@/components/shared/calculation-trace";
import { Disclaimer } from "@/components/shared/disclaimer";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { ClassificationTable } from "./classification-table";
import { ComparisonChart } from "./comparison-chart";
import { ComparisonTable } from "./comparison-table";
import { CorrectionSummary } from "./correction-summary";
import { IndicatorCards } from "./indicator-cards";
import { OutOfTargetChips } from "./out-of-target-chips";
import { ResultsSectionHeader } from "./results-section-header";

const TITLE_ID = "analysis-results-title";

export function AnalysisResults({ result }: { result: AnalysisResult }) {
  return (
    <section aria-labelledby={TITLE_ID} className="flex flex-col gap-4 md:gap-6">
      <ResultsSectionHeader id={TITLE_ID} />
      <IndicatorCards indicators={result.indicators} />
      <ClassificationTable
        classifications={result.classifications}
        clayBand={result.soil.clayBand}
        customizedAttributes={result.customizedAttributes}
      />
      <OutOfTargetChips items={result.outOfTarget} />
      <CorrectionSummary result={result} />
      <ComparisonTable rows={result.comparison} />
      <ComparisonChart rows={result.comparison} />
      <CalculationTrace groups={result.trace} defaultOpen={false} />
      <Disclaimer kind="support" />
    </section>
  );
}
