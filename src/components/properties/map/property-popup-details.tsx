import { ptBR } from "@/i18n/pt-BR";
import type { PropertyPopup } from "./model/popup";

const texts = ptBR.propertiesMap.popup;

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <li className="flex justify-between gap-3">
      <span className="text-muted-foreground">
        {label}
        <span className="sr-only">: </span>
      </span>
      <span className="min-w-0 text-right wrap-anywhere">{value}</span>
    </li>
  );
}

function Notes({ notes }: { notes?: string }) {
  if (!notes) return null;
  return <Detail label={texts.notes} value={notes} />;
}

/** The figures of the popup (CA05, CA06); scrolls when long notes do not fit the map. */
export function PropertyPopupDetails({ popup }: { popup: PropertyPopup }) {
  return (
    <ul className="flex max-h-[min(6rem,15svh)] lg:max-h-40 flex-col gap-1 overflow-y-auto text-xs">
      <Detail label={texts.municipality} value={popup.municipality} />
      <Detail label={texts.area} value={popup.area} />
      <Detail label={texts.samplingCount} value={popup.samplingCount} />
      <Detail label={texts.positionedPoints} value={popup.positionedPoints} />
      <Detail label={texts.hectaresPerPoint} value={popup.hectaresPerPoint} />
      <Notes notes={popup.notes} />
    </ul>
  );
}
