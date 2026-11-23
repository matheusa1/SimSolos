"use client";

import { NumberField } from "@/components/shared/number-field";
import { SelectField } from "@/components/shared/select-field";
import { ptBR } from "@/i18n/pt-BR";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import { clayBandOptions, gypsumMethodOptions, potassiumUnitOptions, selectedGypsumMethod, type FormValues } from "./simulation-form-model";

const { common, simulations } = ptBR;
const labels = simulations.fields;
const units = common.units;

export type SimulationInputsProps = {
  kind: ProductKind;
  values: FormValues;
  fieldErrors: FieldErrors;
  onChange: (name: string, value: string) => void;
  disabled: boolean;
};

type FieldProps = SimulationInputsProps & { name: string; label: string; unit?: string; hint?: string; required?: boolean };

/** Number input bound to one shared simulation field; ids are prefixed by kind since every tab stays mounted. */
function InputField({ kind, values, fieldErrors, onChange, disabled, name, label, unit, hint, required = true }: FieldProps) {
  const handleChange = (value: string) => onChange(name, value);

  return (
    <NumberField
      id={`${kind}-${name}`}
      name={name}
      label={label}
      unit={unit}
      hint={hint}
      required={required}
      value={values[name] ?? ""}
      onChange={handleChange}
      error={fieldErrors[name]}
      disabled={disabled}
    />
  );
}

type ChoiceProps = SimulationInputsProps & { name: string; label: string; options: { value: string; label: string }[]; hint?: string };

function ChoiceField({ kind, values, fieldErrors, onChange, disabled, name, label, options, hint }: ChoiceProps) {
  const handleChange = (value: string) => onChange(name, value);

  return (
    <SelectField
      id={`${kind}-${name}`}
      name={name}
      label={label}
      value={values[name] ?? ""}
      onChange={handleChange}
      options={options}
      hint={hint}
      error={fieldErrors[name]}
      disabled={disabled}
    />
  );
}

const fieldGridClassName = "grid gap-4 sm:grid-cols-2";

export function PhosphorusInputs(props: SimulationInputsProps) {
  return (
    <div className={fieldGridClassName}>
      <InputField {...props} name="current" label={labels.phosphorusCurrent} unit={units["mg/dm3"]} />
      <ChoiceField {...props} name="clayBand" label={labels.clayBand} options={clayBandOptions()} hint={labels.clayBandHint} />
      <InputField {...props} name="target" label={labels.phosphorusTarget} unit={units["mg/dm3"]} />
      <InputField {...props} name="depthCm" label={labels.depthCm} unit={units.cm} />
    </div>
  );
}

export function PotassiumInputs(props: SimulationInputsProps) {
  return (
    <div className={fieldGridClassName}>
      <InputField {...props} name="current" label={labels.potassiumCurrent} />
      <ChoiceField {...props} name="potassiumUnit" label={labels.potassiumUnit} options={potassiumUnitOptions()} />
      <ChoiceField {...props} name="clayBand" label={labels.clayBand} options={clayBandOptions()} hint={labels.clayBandHint} />
      <InputField {...props} name="target" label={labels.potassiumTarget} unit={units["cmolc/dm3"]} />
      <InputField {...props} name="depthCm" label={labels.depthCm} unit={units.cm} />
    </div>
  );
}

export function LimingInputs(props: SimulationInputsProps) {
  return (
    <div className={fieldGridClassName}>
      <InputField {...props} name="baseSaturation" label={labels.baseSaturation} unit={units.percent} />
      <InputField {...props} name="targetBaseSaturation" label={labels.targetBaseSaturation} unit={units.percent} />
      <InputField {...props} name="potentialCec" label={labels.potentialCec} unit={units["cmolc/dm3"]} />
      <InputField {...props} name="depthCm" label={labels.incorporationDepthCm} unit={units.cm} />
    </div>
  );
}

function GypsumClayField(props: SimulationInputsProps) {
  if (selectedGypsumMethod(props.values) === "calciumCec") return null;
  return <InputField {...props} name="clayPercent" label={labels.clayPercent} unit={units.percent} />;
}

/** Mg and K only matter to the CTCe method, where Ca and Al also become mandatory. */
function GypsumCecFields(props: SimulationInputsProps) {
  if (selectedGypsumMethod(props.values) !== "calciumCec") return null;
  return (
    <>
      <InputField {...props} name="subsoilMagnesium" label={labels.subsoilMagnesium} unit={units["cmolc/dm3"]} />
      <InputField {...props} name="subsoilPotassium" label={labels.subsoilPotassium} unit={units["cmolc/dm3"]} />
    </>
  );
}

export function GypsumInputs(props: SimulationInputsProps) {
  const hintId = `${props.kind}-subsoil-hint`;
  const method = selectedGypsumMethod(props.values);
  const isCec = method === "calciumCec";
  const methodHint = ptBR.simulations.gypsumMethods[method].description;
  const subsoilHint = isCec ? labels.subsoilHintCec : labels.subsoilHint;

  return (
    <div className="flex flex-col gap-4">
      <div className={fieldGridClassName}>
        <ChoiceField {...props} name="method" label={labels.gypsumMethod} options={gypsumMethodOptions()} hint={methodHint} />
        <GypsumClayField {...props} />
      </div>
      <fieldset aria-describedby={hintId} className="flex flex-col gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-medium">{labels.subsoilTitle}</legend>
        <p id={hintId} className="text-xs text-muted-foreground">
          {subsoilHint}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <InputField {...props} name="subsoilCalcium" label={labels.subsoilCalcium} unit={units["cmolc/dm3"]} required={isCec} />
          <GypsumCecFields {...props} />
          <InputField {...props} name="subsoilAluminum" label={labels.subsoilAluminum} unit={units["cmolc/dm3"]} required={isCec} />
          <InputField
            {...props}
            name="subsoilAluminumSaturation"
            label={labels.subsoilAluminumSaturation}
            unit={units.percent}
            required={false}
          />
        </div>
      </fieldset>
    </div>
  );
}

const inputsByKind = {
  phosphorus: PhosphorusInputs,
  potassium: PotassiumInputs,
  lime: LimingInputs,
  gypsum: GypsumInputs,
} satisfies Record<ProductKind, (props: SimulationInputsProps) => React.ReactNode>;

export function SimulationInputs(props: SimulationInputsProps) {
  const Inputs = inputsByKind[props.kind];
  return <Inputs {...props} />;
}
