"use client";

import { ptBR } from "@/i18n/pt-BR";
import type { ProductKind } from "@/reference-data";
import { GypsumInputs } from "./gypsum-inputs";
import { clayBandOptions, potassiumUnitOptions } from "./simulation-form-model";
import { ChoiceField, fieldGridClassName, InputField, type SimulationInputsProps } from "./simulation-input-fields";

const { common, simulations } = ptBR;
const labels = simulations.fields;
const units = common.units;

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
