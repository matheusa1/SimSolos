import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import type { HistoryStatus } from "@/server/analysis/record-interpretation";
import { AnalysisResults } from "./analysis-results";
import { AnalysisResultsPlaceholder } from "./analysis-results-placeholder";
import { HistoryNotice } from "./history-notice";

type ResultsSlotProps = { result: AnalysisResult | null; historyStatus: HistoryStatus | null; isPending: boolean };

/** The results with the notice about their saving (CA02, CA12). */
export function ResultsSlot({ result, historyStatus, isPending }: ResultsSlotProps) {
  return (
    <div className="flex flex-col gap-4">
      <HistoryNotice status={historyStatus} isPending={isPending} />
      <ResultsContent result={result} />
    </div>
  );
}

/** The placeholder holds the place until the first successful interpretation. */
function ResultsContent({ result }: { result: AnalysisResult | null }) {
  if (result === null) return <AnalysisResultsPlaceholder />;
  return <AnalysisResults result={result} />;
}
