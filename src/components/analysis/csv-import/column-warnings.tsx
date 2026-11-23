import { Alert } from "@/components/ui/alert";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { elementLabel, missingInfoLabel } from "./csv-import-labels";
import { derivedElements, missingInfo, type DerivedElement } from "./model/wizard-state-derived";
import type { WizardState } from "./model/wizard-state";

const texts = ptBR.csvImport.columns;

/** Plain alert box: the live region is the persistent container that wraps all notices. */
function Notice({ children }: { children: string }) {
  return <Alert role={undefined}>{children}</Alert>;
}

function derivedText(element: DerivedElement): string {
  if (element === "carbon") return texts.carbonFromOrganicMatter;
  return fillTemplate(texts.calculatedWarning, { element: elementLabel(element) });
}

function DerivedNotices({ state }: { state: WizardState }) {
  return derivedElements(state).map((element) => <Notice key={element}>{derivedText(element)}</Notice>);
}

function MissingInfoNotice({ state }: { state: WizardState }) {
  const items = missingInfo(state);
  if (items.length === 0) return null;
  return <Notice>{fillTemplate(texts.missingRequired, { items: items.map(missingInfoLabel).join(", ") })}</Notice>;
}

function MissingHeadersNotices({ state }: { state: WizardState }) {
  return state.missingHeaders.map((header) => (
    <Notice key={header}>{fillTemplate(texts.savedColumnMissing, { header })}</Notice>
  ));
}

function NoUsableSamples({ show }: { show: boolean }) {
  if (!show) return null;
  return <Notice>{texts.noUsableSamples}</Notice>;
}

export function ColumnWarnings({ state, canNext }: { state: WizardState; canNext: boolean }) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <DerivedNotices state={state} />
      <MissingInfoNotice state={state} />
      <MissingHeadersNotices state={state} />
      <NoUsableSamples show={!canNext} />
    </div>
  );
}
