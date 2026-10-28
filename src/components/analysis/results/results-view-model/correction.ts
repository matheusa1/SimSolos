import type { Unit } from "@/agronomy/types";
import { formatQuantity } from "@/lib/format";
import type { AnalysisResult, AnalysisTargets, CorrectionPlan } from "@/server/analysis/interpret-analysis";
import { common, percentText, productLabel, texts } from "./labels";

export type CorrectionDetailView = { label: string; value: string };

export type CorrectionItemView = {
  key: "lime" | "phosphorus" | "potassium";
  title: string;
  product: string;
  details: CorrectionDetailView[];
  dose: string;
};

function doseText(needed: boolean, dose: number, unit: Unit): string {
  if (!needed) return texts.correction.noNeed;
  return formatQuantity(dose, unit);
}

function targetText(value: number, unit: Unit, defaultApplied: boolean): string {
  const quantity = formatQuantity(value, unit);
  if (!defaultApplied) return quantity;
  return `${quantity} ${texts.correction.defaultTargetNote}`;
}

/** Liming is skipped (not "not needed") when V% could not be computed. */
function limeDoseText(plan: CorrectionPlan["liming"], baseSaturation: number | null): string {
  if (baseSaturation === null) return common.notCalculated;
  return doseText(plan.result.needed, plan.result.doseTHa, "t/ha");
}

function limeItem(plan: CorrectionPlan["liming"], baseSaturation: number | null): CorrectionItemView {
  const labels = texts.correction.lime;
  return {
    key: "lime",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.prnt, value: percentText(plan.params.prnt) },
      { label: labels.cao, value: percentText(plan.params.caoPercent) },
      { label: labels.mgo, value: percentText(plan.params.mgoPercent) },
    ],
    dose: limeDoseText(plan, baseSaturation),
  };
}

function phosphorusItem(plan: CorrectionPlan["phosphorus"], targets: AnalysisTargets): CorrectionItemView {
  const labels = texts.correction.phosphorus;
  return {
    key: "phosphorus",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.oxide, value: percentText(plan.params.p2o5Percent) },
      { label: labels.efficiency, value: percentText(plan.params.efficiencyPercent) },
      {
        label: labels.target,
        value: targetText(targets.phosphorusMgDm3, "mg/dm3", targets.phosphorusDefaultApplied),
      },
    ],
    dose: doseText(plan.result.needed, plan.result.doseKgHa, "kg/ha"),
  };
}

function potassiumItem(plan: CorrectionPlan["potassium"], targets: AnalysisTargets): CorrectionItemView {
  const labels = texts.correction.potassium;
  return {
    key: "potassium",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.oxide, value: percentText(plan.params.k2oPercent) },
      { label: labels.efficiency, value: percentText(plan.params.efficiencyPercent) },
      {
        label: labels.targetSaturation,
        value: percentText(targets.potassiumSaturationPercent),
      },
      { label: labels.target, value: formatQuantity(targets.potassiumCmolcDm3, "cmolc/dm3") },
    ],
    dose: doseText(plan.result.needed, plan.result.doseKgHa, "kg/ha"),
  };
}

export function correctionItems(result: AnalysisResult): CorrectionItemView[] {
  const { correction, targets, indicators } = result;
  return [
    limeItem(correction.liming, indicators.baseSaturation),
    phosphorusItem(correction.phosphorus, targets),
    potassiumItem(correction.potassium, targets),
  ];
}
