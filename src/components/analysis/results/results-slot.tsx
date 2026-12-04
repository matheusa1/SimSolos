import type { AnalysisViewState } from "../use-analysis-view";
import { AnalysisResults } from "./analysis-results";
import { AnalysisResultsPlaceholder } from "./analysis-results-placeholder";
import { HistoryNotice } from "./history-notice";

type ResultsView = Pick<AnalysisViewState, "result" | "historyStatus" | "overridesWarning" | "resultOrigin" | "isPending">;

/** The results with the notice about their saving (CA02, CA12) or the rules they used (CA23). */
export function ResultsSlot({ view }: { view: ResultsView }) {
  const { result, historyStatus, overridesWarning, resultOrigin, isPending } = view;
  return (
    <div className="flex flex-col gap-4">
      <HistoryNotice historyStatus={historyStatus} overridesWarning={overridesWarning} isPending={isPending} />
      <ResultsContent result={result} origin={resultOrigin} />
    </div>
  );
}

type ResultsContentProps = { result: ResultsView["result"]; origin: ResultsView["resultOrigin"] };

/** The placeholder holds the place until the first successful interpretation. */
function ResultsContent({ result, origin }: ResultsContentProps) {
  if (result === null) return <AnalysisResultsPlaceholder />;
  return <AnalysisResults result={result} origin={origin} />;
}
