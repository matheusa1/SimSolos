import { formatNumber, formatQuantity } from "@/lib/format";
import { clayBands, parameters } from "@/reference-data";
import { common, references, shortCitations } from "./shared";
import type { LabeledValue, NutrientTargetRow } from "./types";

export function limingItems(): LabeledValue[] {
  const labels = references.parameters.liming;
  return [
    { label: labels.referenceDepth, value: formatQuantity(parameters.liming.referenceDepthCm, "cm") },
    { label: labels.defaultTarget, value: formatQuantity(parameters.liming.defaultTargetBaseSaturation, "percent") },
    {
      label: labels.tolerance,
      value: formatQuantity(parameters.calciumMagnesiumTolerance.cmolcDm3, "cmolc/dm3"),
    },
  ];
}

export function nutrientTargetRows(): NutrientTargetRow[] {
  return clayBands.map((band) => {
    const target = parameters.nutrientTargets.byClayBand[band.key];
    return {
      clayBand: common.clayBands[band.key],
      phosphorus: formatQuantity(target.phosphorusMgDm3, "mg/dm3"),
      potassium: formatQuantity(target.potassiumCmolcDm3, "cmolc/dm3"),
    };
  });
}

export function gypsumItems(): LabeledValue[] {
  const labels = references.parameters.gypsum;
  return [
    {
      label: labels.clayFactor50,
      value: `${formatNumber(parameters.gypsum.clayFactorsKgHaPerPercent.clay50, "none")} ${labels.clayFactorUnit}`,
    },
    {
      label: labels.clayFactor60,
      value: `${formatNumber(parameters.gypsum.clayFactorsKgHaPerPercent.clay60, "none")} ${labels.clayFactorUnit}`,
    },
    {
      label: labels.calciumSaturationTarget,
      value: formatNumber(parameters.gypsum.calciumSaturation.targetFraction, "none"),
    },
    {
      label: labels.calciumSaturationFactor,
      value: `${formatNumber(parameters.gypsum.calciumSaturation.factorTHaPerCmolc, "none")} ${labels.calciumSaturationFactorUnit}`,
    },
    { label: labels.referenceCalcium, value: formatQuantity(parameters.gypsum.referenceCalciumPercent, "percent") },
  ];
}

export function organicMatterItems(): LabeledValue[] {
  const labels = references.parameters.organicMatter;
  const { divisor, sourceIds } = parameters.organicMatterToCarbon;
  return [
    { label: labels.factor, value: formatNumber(divisor, "none") },
    { label: labels.source, value: shortCitations(sourceIds) },
  ];
}

export function gypsumCriteriaItems(): LabeledValue[] {
  const labels = references.parameters.gypsum;
  const criteria = parameters.gypsum.subsoilCriteria;
  return [
    { label: labels.calciumBelow, value: formatQuantity(criteria.calciumBelowCmolcDm3, "cmolc/dm3") },
    { label: labels.aluminumAbove, value: formatQuantity(criteria.aluminumAboveCmolcDm3, "cmolc/dm3") },
    {
      label: labels.aluminumSaturationAbove,
      value: formatQuantity(criteria.aluminumSaturationAbovePercent, "percent"),
    },
  ];
}
