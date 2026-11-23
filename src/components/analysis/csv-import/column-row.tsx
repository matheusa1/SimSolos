import { SelectField } from "@/components/shared/select-field";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { elementLabel, unitLabel } from "./csv-import-labels";
import { ConvertedPreview } from "./converted-preview";
import { defaultUnitOf } from "./model/mapping-columns";
import { UNITS_BY_ELEMENT, type MappingElement, type MappingUnit } from "./model/mapping-types";
import type { WizardState } from "./model/wizard-state";
import type { CsvImportWizard } from "./use-csv-import-wizard";

const texts = ptBR.csvImport.columns;

/** Sentinel for "Não informar"; unlikely to collide with a real CSV header. */
const NOT_INFORMED = "__csv-not-informed__";

type RowProps = { wizard: CsvImportWizard; element: MappingElement };

function selectedUnit(state: WizardState, element: MappingElement): MappingUnit {
  return state.mapping?.columns[element]?.unit ?? defaultUnitOf(element);
}

const headerOf = (value: string): string | null => (value === NOT_INFORMED ? null : value);

function FixedUnit({ unit }: { unit: MappingUnit }) {
  if (unit === "none") return null;
  return <p className="text-sm text-muted-foreground">{fillTemplate(texts.unitFixed, { unit: unitLabel(unit) })}</p>;
}

function UnitCell({ wizard, element }: RowProps) {
  const units = UNITS_BY_ELEMENT[element];
  const unit = selectedUnit(wizard.state, element);
  if (units.length === 1) return <FixedUnit unit={unit} />;
  const options = units.map((value) => ({ value, label: unitLabel(value) }));
  return (
    <SelectField
      id={`csv-unit-${element}`}
      label={`${texts.unit} — ${elementLabel(element)}`}
      value={unit}
      options={options}
      disabled={!wizard.state.mapping?.columns[element]}
      onChange={(value) => wizard.setUnit(element, value as MappingUnit)}
    />
  );
}

export function ColumnRow({ wizard, element }: RowProps) {
  const headers = wizard.state.file?.table.headers ?? [];
  const options = [
    { value: NOT_INFORMED, label: texts.notInformed },
    ...headers.map((header) => ({ value: header, label: header })),
  ];
  const current = wizard.state.mapping?.columns[element]?.header ?? NOT_INFORMED;
  return (
    <li className="grid grid-cols-1 gap-3 rounded-lg border p-3 md:grid-cols-3">
      <SelectField
        id={`csv-column-${element}`}
        label={`${texts.column} — ${elementLabel(element)}`}
        value={current}
        options={options}
        onChange={(value) => wizard.setColumn(element, headerOf(value))}
      />
      <UnitCell wizard={wizard} element={element} />
      <ConvertedPreview state={wizard.state} element={element} />
    </li>
  );
}
